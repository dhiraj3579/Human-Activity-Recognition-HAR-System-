# ActiVision-AI: Human Activity Recognition (HAR) System

ActiVision-AI is a real-time activity monitor that uses the **Gemini 3 Flash** multimodal model to "see" and understand human actions through a webcam. Built with a focus on low-latency analysis and a modern "Mission Control" UI, it provides a live timeline of detected behaviors like typing, standing, or exercising.

## 🚀 Features

- **Real-time Video Feed**: Accesses your webcam via the browser's MediaDevices API.
- **Intelligent Analysis**: Captures frames periodically and uses Gemini 3 Flash to identify human activities.
- **Activity Log**: Maintains a persistent history of detected actions with precise timestamps.
- **Modern Dashboard**: A sleek, dark-mode interface designed for high visibility and technical precision.
- **Zero-Shot Recognition**: No custom model training required—leverages Gemini's broad visual understanding.

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **AI**: Google Gemini API (`@google/genai`)
- **Styling**: Tailwind CSS (v4)
- **Icons**: Lucide React
- **Animations**: Framer Motion

## ⚙️ Setup & Installation

### 1. Clone the repository
```bash
git clone https://github.com/your-username/ActiVision-AI.git
cd ActiVision-AI
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env` file in the root directory and add your Gemini API key:
```env
GEMINI_API_KEY=your_api_key_here
```

### 4. Start the development server
```bash
npm run dev
```

## 🧠 How It Works

1. **Capture**: The application uses a hidden HTML5 Canvas to grab a snapshot from the live video stream every 3 seconds.
2. **Process**: The snapshot is converted to a base64-encoded JPEG.
3. **Analyze**: The image is sent to the Gemini 3 Flash model with a specific prompt to identify the human activity.
4. **Display**: The returned activity is displayed on the main dashboard and appended to the real-time activity log.

## 📝 License

This project is licensed under the Apache-2.0 License.
