# 🎓 AI Course Studio

### AI-Powered Learning and Course Management Platform

## 📌 About the Project

AI Course Studio is an AI-powered educational platform designed to enhance the learning experience through intelligent learning assistance, video analysis, course management, and personalized educational features.

The platform combines modern web technologies with Artificial Intelligence to provide an interactive and user-friendly learning environment.

## ✨ Key Features

- **AI Tutor:** AI-powered learning assistance to support students.
- **Video Analysis:** Video analysis pipeline for processing and analyzing educational video content.
- **Video Recommendations:** Video recommendation functionality to support learning.
- **Examinations:** Exam-related functionality for evaluating learning progress.
- **Certificates:** Certificate generation and management functionality.
- **Interactive Interface:** User-friendly interface for an improved learning experience.
- **AI Integration:** Integration with Google Generative AI services.

## 🛠️ Technologies Used

### Frontend
- TypeScript
- React
- JSX / TSX
- Vite
- CSS

### Backend
- Node.js
- TypeScript
- Express (if used in the project)

### AI & Integration
- Google Generative AI
- API Integration

### Development Tools
- npm
- Bun
- Git
- GitHub

## 📂 Project Structure

```text
AI-Course-Studio/
│
├── .aistudio/
│
├── public/
│   └── assets/
│       └── aistudio/
│
├── src/
│   ├── assets/
│   │   └── images/
│   │
│   ├── components/
│   ├── pages/
│   ├── server/
│   ├── types/
│   ├── utils/
│   │
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
│
├── tests/
│   ├── aiTutor.test.ts
│   ├── videoAnalysisPipeline.test.ts
│   └── videoRecommendation.test.ts
│
├── .env.example
├── .gitignore
├── README.md
├── bun.lock
├── index.html
├── metadata.json
├── package.json
├── server.ts
├── tsconfig.json
└── vite.config.ts
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Rakesh636161/Ai-Studio.git
```

### 2. Navigate to the Project Folder

```bash
cd Ai-Studio
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file using the provided `.env.example` file.

Add the API keys required by the application.

```env
GEMINI_API_KEY=your_api_key_here
```

Use the exact environment variable names specified by your project.

**Important:** Never upload your actual API keys or `.env` file to GitHub.

### 5. Run the Development Server

```bash
npm run dev
```

Open the local URL displayed in your terminal.

## 🏗️ Build for Production

To create a production build, run:

```bash
npm run build
```

To preview the production build, run:

```bash
npm run preview
```

## 🧪 Testing

The project includes test files for:

- AI Tutor
- Video Analysis Pipeline
- Video Recommendation

## 🔐 Security

- API keys are stored using environment variables.
- Sensitive credentials should not be committed to GitHub.
- The `.env.example` file provides a template for environment configuration.

## 🚀 Future Enhancements

- Enhanced AI-powered personalized learning.
- Additional interactive learning features.
- Improved video-based learning experiences.
- Advanced student progress tracking.
- More intelligent course recommendations.

## 👨‍💻 Developer

**Project Name:** AI Course Studio

**Primary Programming Language:** TypeScript

**Project Type:** AI-Based Educational Platform

## 📄 License

This project is developed for educational and learning purposes.
