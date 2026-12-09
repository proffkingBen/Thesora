

# Thesora

**Your research. Your knowledge. One intelligent workspace.**

Thesora is a full-stack research paper management platform that helps users organize academic papers, read and download PDFs, and ask questions about their documents using AI.

## Overview

Research papers can be difficult to manage and time-consuming to understand. Thesora brings paper organization, PDF reading, and AI-assisted research into one workspace.

Users can upload and manage their academic papers, search their library, read documents, and interact with an AI assistant that answers questions using the content of their selected paper.

## Features

- **User authentication** — Create an account and securely access your personal library.
- **Paper management** — Upload, view, organize, and delete research papers.
- **PDF reader** — Read papers directly in the application.
- **Download papers** — Download uploaded documents when needed.
- **AI paper assistant** — Ask questions about a selected paper and receive context-based answers.
- **Source references** — Help users trace AI responses back to relevant sections or pages of a paper.
- **Paper library** — Browse and search uploaded documents.
- **Responsive interface** — Use the application across desktop and mobile screen sizes.

## Tech Stack

### Frontend
- React
- Vite
- Tailwind CSS
- React Router
- Axios
- React PDF
- Lucide React

### Backend
- Node.js
- Express.js
- PostgreSQL
- Prisma ORM
- JSON Web Tokens (JWT)

### AI and Document Processing
- AI API for question answering
- PDF text extraction
- Retrieval-Augmented Generation (RAG) for paper-based responses

### File Storage
- Supabase Storage or Cloudflare R2 for PDF files

## How It Works

1. A user creates an account and signs in.
2. The user uploads a research paper in PDF format.
3. Thesora stores the paper and its associated metadata.
4. The document is processed so its text can be searched and retrieved.
5. The user opens a paper and asks the AI assistant a question.
6. Thesora retrieves relevant passages and uses them to generate an answer.
7. Where available, the response includes references to the source paper.

## Project Structure

```text
thesora/
├── frontend/       # React + Vite application
├── backend/        # Express API and Prisma
├── README.md
└── .gitignore
```

## Getting Started

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/thesora.git
cd thesora
```

### 2. Install dependencies

Install the frontend and backend dependencies:

```bash
cd frontend
npm install

cd ../backend
npm install
```

### 3. Configure environment variables

Create a `.env` file in the backend directory. Add the required values for your database, authentication, file storage, and AI provider.

Example:

```env
DATABASE_URL="your_postgresql_connection_string"
JWT_SECRET="your_secure_secret"
AI_API_KEY="your_ai_api_key"

STORAGE_URL="your_storage_url"
STORAGE_KEY="your_storage_key"
```

**Do not commit your `.env` file or expose secret keys in the frontend.**

### 4. Set up the database

From the backend directory, run the database migrations using the Prisma commands configured for this project.

```bash
npx prisma migrate dev
```

### 5. Start the application

Start the backend and frontend in separate terminals using their configured development scripts.

```bash
# Backend
npm run dev
```

```bash
# Frontend
npm run dev
```

The frontend will display the local development URL in the terminal.

> Setup commands may change as the project develops. Follow the scripts and Prisma 7 configuration in the repository.

## AI Assistant and Document Grounding

Thesora is designed to answer questions using the contents of a user's selected research paper.

The intended workflow uses **Retrieval-Augmented Generation (RAG)**:

- Extract text from uploaded PDFs.
- Divide the text into smaller passages.
- Retrieve passages relevant to the user's question.
- Provide those passages to the AI model as context.
- Generate an answer grounded in the retrieved content.

The assistant should communicate when the paper does not contain enough information to answer a question, rather than inventing details.

## Security and Privacy

Thesora is designed with the following safeguards in mind:

- Users should only access papers they are authorized to view.
- Uploaded files should be validated before processing.
- Private files should not be exposed through public storage links.
- API keys and secrets should remain on the backend.
- AI responses should be grounded in retrieved document content.

## Project Status

🚧 **In Development**

Features, architecture, and setup instructions may change as development progresses.

## Roadmap

- [ ] User registration and login
- [ ] Secure PDF upload and storage
- [ ] Paper library and metadata management
- [ ] PDF viewing and downloading
- [ ] PDF text extraction and processing
- [ ] AI question answering for a selected paper
- [ ] Source and page references in AI responses
- [ ] Search and filtering
- [ ] Chat history
- [ ] Multi-paper research assistance

## Contributing

Contributions, ideas, and feedback are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Commit your changes.
4. Open a pull request describing your contribution.

## License

This project is currently under development. A license will be added when the project’s licensing terms are decided.

---

**Thesora** — *Understand more. Search less.*

