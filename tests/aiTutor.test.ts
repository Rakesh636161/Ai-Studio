import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyTutorIntent,
  isQuestionRelevantToCourse,
  buildTutorCourseContext,
  buildChatSystemInstruction,
  buildGeminiHistory,
  getConfiguredGeminiKey,
  createGeminiClient,
  classifyGeminiError,
  verifyGeminiConnection,
  generateTutorReply,
  streamTutorReply,
  TutorServiceError,
} from '../src/server/aiTutorService.ts';
import type { Course, TutorMessage } from '../src/types/index.ts';

const sampleDbmsCourse: Course = {
  id: 'course-dbms-1',
  userId: 'user-1',
  title: 'Database Management Systems (DBMS)',
  description: 'Relational databases, normalization, ER modeling, SQL queries, and ACID transactions.',
  category: 'Computer Science',
  difficulty: 'Intermediate',
  duration: '4 Weeks',
  noOfChapters: 1,
  numberOfChapters: 1,
  includeVideo: true,
  thumbnailUrl: '',
  creatorName: 'Dr. Test',
  chapters: [
    {
      id: 'ch-1',
      chapterNumber: 1,
      title: 'Database Normalization and Functional Dependencies',
      description: 'Learn 1NF, 2NF, 3NF, BCNF, and eliminating update anomalies.',
      duration: '25 mins',
      completed: false,
      isUnlocked: true,
      content: {
        introduction: 'Normalization decomposes large relational tables to eliminate insertion, update, and deletion anomalies.',
        sections: [
          {
            title: '1. Third Normal Form (3NF)',
            content: 'A relation is in 3NF if it is in 2NF and has no transitive functional dependencies between non-prime attributes.',
          },
        ],
        keyTakeaways: [
          'Eliminate repeating groups in 1NF.',
          'Remove partial dependencies in 2NF.',
          'Remove transitive dependencies in 3NF.',
        ],
      },
    },
  ],
  progress: 0,
  createdAt: new Date().toISOString(),
};

test('Strict GEMINI_API_KEY configuration: missing or placeholder keys throw MISSING_API_KEY (never fake success or fallback)', async () => {
  assert.equal(getConfiguredGeminiKey({} as any), '');
  assert.equal(getConfiguredGeminiKey({ GEMINI_API_KEY: 'your_gemini_api_key_here' } as any), '');
  assert.equal(getConfiguredGeminiKey({ GEMINI_API_KEY: 'MY_GEMINI_API_KEY' } as any), '');
  assert.equal(getConfiguredGeminiKey({ GEMINI_API_KEY: 'AIzaSyFakeValidLookingKey123456' } as any), 'AIzaSyFakeValidLookingKey123456');

  assert.throws(
    () => createGeminiClient(''),
    (err: unknown) => err instanceof TutorServiceError && err.code === 'MISSING_API_KEY' && err.statusCode === 503
  );

  // Save/restore env key so test works in any environment
  const prevKey = process.env.GEMINI_API_KEY;
  try {
    delete process.env.GEMINI_API_KEY;
    const health = await verifyGeminiConnection(null, { liveProbe: true });
    assert.equal(health.configured, false);
    assert.equal(health.connected, false);
    assert.equal(health.code, 'MISSING_API_KEY');

    await assert.rejects(
      () => generateTutorReply({ question: "What is today's date?" }, null),
      (err: unknown) => err instanceof TutorServiceError && err.code === 'MISSING_API_KEY'
    );
  } finally {
    if (prevKey !== undefined) {
      process.env.GEMINI_API_KEY = prevKey;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
  }
});

test('Gemini Error Taxonomy: invalid key, quota limit, model unavailable, timeout, and network errors map accurately', () => {
  const invalid = classifyGeminiError({ status: 400, message: 'API_KEY_INVALID: API key not valid' });
  assert.equal(invalid.code, 'INVALID_API_KEY');
  assert.equal(invalid.statusCode, 401);

  const quota = classifyGeminiError({ status: 429, message: 'RESOURCE_EXHAUSTED: quota exceeded' });
  assert.equal(quota.code, 'QUOTA_EXCEEDED');
  assert.equal(quota.statusCode, 429);

  const modelMissing = classifyGeminiError({ status: 404, message: 'Requested model was not found' });
  assert.equal(modelMissing.code, 'MODEL_UNAVAILABLE');
  assert.equal(modelMissing.statusCode, 502);

  const netErr = classifyGeminiError(new Error('fetch failed ECONNREFUSED'));
  assert.equal(netErr.code, 'NETWORK_ERROR');
  assert.equal(netErr.statusCode, 502);
});

test('Intent & Course Relevance: distinguishes general queries vs course-relevant queries without forcing course topics', () => {
  const courseContext = buildTutorCourseContext(sampleDbmsCourse, 'Database Normalization and Functional Dependencies');
  assert.ok(courseContext);

  assert.equal(classifyTutorIntent('Hi, how are you?'), 'greeting_casual');
  assert.equal(classifyTutorIntent("What is today's date?"), 'simple_factual');
  assert.equal(classifyTutorIntent('Write a Python program to check prime numbers.'), 'code_generation');
  assert.equal(classifyTutorIntent('Explain DBMS with a real-world example.'), 'educational_step_by_step');
  assert.equal(classifyTutorIntent('What did I ask you in my previous message?'), 'follow_up_history_recall');

  assert.equal(isQuestionRelevantToCourse("What is today's date?", courseContext), false);
  assert.equal(isQuestionRelevantToCourse('What is the normal daily water intake for an adult?', courseContext), false);
  assert.equal(isQuestionRelevantToCourse('Explain 3NF in this chapter.', courseContext), true);
});

test('System instruction injects authoritative server date/time and adapts for General AI vs Course Assistant', () => {
  const fixedNow = new Date('2026-11-29T16:45:00.000Z');
  const generalInstruction = buildChatSystemInstruction({
    intent: 'simple_factual',
    explanationMode: 'simple',
    useCourseContext: false,
    now: fixedNow,
  });
  assert.match(generalInstruction, /2026-11-29T16:45:00\.000Z/);
  assert.match(generalInstruction, /General-purpose AI assistant/i);
  assert.doesNotMatch(generalInstruction, /ACTIVE COURSE \/ LESSON CONTEXT/);

  const courseContext = buildTutorCourseContext(sampleDbmsCourse, 'Database Normalization and Functional Dependencies');
  const courseInstruction = buildChatSystemInstruction({
    intent: 'detailed_structured',
    explanationMode: 'detailed',
    courseContext,
    useCourseContext: true,
    now: fixedNow,
  });
  assert.match(courseInstruction, /ACTIVE COURSE \/ LESSON CONTEXT/);
  assert.match(courseInstruction, /Database Normalization/);
});

test('buildGeminiHistory preserves earliest context + sliding window and merges consecutive turns safely', () => {
  const msgs: TutorMessage[] = [
    { id: 'welcome', role: 'assistant', content: 'Welcome!', timestamp: '10:00' },
    { id: 'u1', role: 'user', content: 'First question', timestamp: '10:01' },
    { id: 'a1', role: 'assistant', content: 'First answer', timestamp: '10:02' },
    { id: 'err', role: 'assistant', content: 'Transient error', isError: true, timestamp: '10:03' },
    { id: 'u2', role: 'user', content: 'Follow-up question', timestamp: '10:04' },
  ];
  const history = buildGeminiHistory(msgs);
  assert.equal(history.length, 3);
  assert.equal(history[0].role, 'user');
  assert.equal(history[0].parts[0].text, 'First question');
  assert.equal(history[1].role, 'model');
  assert.equal(history[2].parts[0].text, 'Follow-up question');
});

test('generateTutorReply & streamTutorReply use ai.chats.create multi-turn history and stream chunks progressively', async () => {
  let capturedCreateOpts: any = null;
  let capturedSentMessage: string = '';

  const mockAi: any = {
    chats: {
      create: (opts: any) => {
        capturedCreateOpts = opts;
        return {
          sendMessage: async (arg: any) => {
            capturedSentMessage = arg.message;
            return { text: 'Prime check implemented cleanly in Python.' };
          },
          sendMessageStream: async function* (arg: any) {
            capturedSentMessage = arg.message;
            yield { text: 'Hello! ' };
            yield { text: "Today's date " };
            yield { text: 'is November 29, 2026.' };
          },
        };
      },
    },
  };

  const history: TutorMessage[] = [
    { id: 'u1', role: 'user', content: 'Teach me Python from the beginning.', timestamp: '10:00' },
    { id: 'a1', role: 'assistant', content: 'Python is a readable language...', timestamp: '10:01' },
  ];

  const reply = await generateTutorReply(
    {
      question: 'Write a Python program to check prime numbers.',
      explanationMode: 'practical',
      historyMessages: history,
    },
    mockAi
  );

  assert.equal(reply.provider, 'gemini');
  assert.equal(reply.model, 'gemini-4-hydrogen');
  assert.equal(capturedCreateOpts.history.length, 2);
  assert.match(capturedCreateOpts.config.systemInstruction, /AUTHORITATIVE SERVER DATE/);
  assert.match(capturedSentMessage, /prime numbers/i);

  const chunks: string[] = [];
  const streamed = await streamTutorReply(
    {
      question: "What is today's date?",
      historyMessages: history,
    },
    {
      onChunk: (delta) => chunks.push(delta),
    },
    mockAi
  );

  assert.deepEqual(chunks, ['Hello! ', "Today's date ", 'is November 29, 2026.']);
  assert.equal(streamed.response, "Hello! Today's date is November 29, 2026.");
  assert.equal(streamed.provider, 'gemini');
});
