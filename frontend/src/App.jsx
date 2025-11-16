// src/App.jsx
import axios from "axios";
import "./App.css";

import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  RefreshCw,
  Copy,
  Check,
  Sparkles,
  Code,
  BookOpen,
  Brain,
} from "lucide-react";

// Componente para renderizar markdown simple
const MarkdownMessage = ({ content }) => {
  const renderContent = (text) => {
    const parts = [];
    let currentIndex = 0;

    // Regex para detectar bloques de código
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    let match;

    while ((match = codeBlockRegex.exec(text)) !== null) {
      // Agregar texto antes del bloque de código
      if (match.index > currentIndex) {
        parts.push({
          type: "text",
          content: text.slice(currentIndex, match.index),
        });
      }

      // Agregar bloque de código
      parts.push({
        type: "code",
        language: match[1] || "text",
        content: match[2].trim(),
      });

      currentIndex = match.index + match[0].length;
    }

    // Agregar texto restante
    if (currentIndex < text.length) {
      parts.push({
        type: "text",
        content: text.slice(currentIndex),
      });
    }

    return parts.length > 0 ? parts : [{ type: "text", content: text }];
  };

  const formatText = (text) => {
    // Negrita
    text = text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    // Itálica
    text = text.replace(/\*(.*?)\*/g, "<em>$1</em>");
    // Código inline
    text = text.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
    // Saltos de línea
    text = text.replace(/\n/g, "<br />");

    return text;
  };

  const parts = renderContent(content);

  return (
    <div className="markdown-content">
      {parts.map((part, index) => {
        if (part.type === "code") {
          return (
            <CodeBlock
              key={index}
              code={part.content}
              language={part.language}
            />
          );
        }
        return (
          <div
            key={index}
            dangerouslySetInnerHTML={{ __html: formatText(part.content) }}
          />
        );
      })}
    </div>
  );
};

// Componente para bloques de código con botón de copiar
const CodeBlock = ({ code, language }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="code-block-container">
      <div className="code-block-header">
        <span className="code-language">{language}</span>
        <button onClick={handleCopy} className="copy-button">
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? "Copiado" : "Copiar"}
        </button>
      </div>
      <pre className="code-block">
        <code>{code}</code>
      </pre>
    </div>
  );
};

function App() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "¡Hola! 👋 Soy tu tutor de **Algoritmos y Estructuras de Datos**.\n\n¿Qué tema quieres repasar hoy? Puedo ayudarte con:\n\n- Estructuras de datos (arrays, listas, árboles, grafos)\n- Algoritmos de ordenamiento y búsqueda\n- Complejidad algorítmica (Big O)\n- Ejercicios prácticos y código",
    },
  ]);
  const [userInput, setUserInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Sugerencias de temas
  const suggestions = [
    { icon: Code, text: "Explícame búsqueda binaria", color: "#6366f1" },
    { icon: BookOpen, text: "¿Qué es Big O notation?", color: "#8b5cf6" },
    { icon: Brain, text: "Ejemplos de pilas y colas", color: "#10b981" },
  ];

  // Auto-scroll al final
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Ajustar altura del textarea automáticamente
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        textareaRef.current.scrollHeight + "px";
    }
  }, [userInput]);

  const handleSendMessage = async (messageText = userInput) => {
    if (!messageText.trim()) return;

    const newUserMessage = { role: "user", content: messageText };
    const updatedMessages = [...messages, newUserMessage];
    setMessages(updatedMessages);
    setUserInput("");
    setIsLoading(true);

    try {
      // Simulación de respuesta (reemplaza con tu llamada real a axios)
      await new Promise((resolve) => setTimeout(resolve, 1500));

      const assistantMessage = {
        role: "assistant",
        content: `Entiendo que quieres aprender sobre: **${messageText}**\n\nAquí tienes un ejemplo de código:\n\n\`\`\`python\ndef ejemplo_funcion(arr):\n    # Implementación básica\n    resultado = []\n    for elemento in arr:\n        resultado.append(elemento * 2)\n    return resultado\n\`\`\`\n\nLa complejidad de este algoritmo es **O(n)** porque recorre el array una sola vez.\n\n¿Quieres que profundice en algún aspecto específico?`,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Error al enviar mensaje:", error);
      const errorMessage = {
        role: "assistant",
        content:
          "Lo siento, tuve un problema al conectar. Asegúrate de que el servidor backend está corriendo.",
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearChat = () => {
    if (
      window.confirm("¿Estás seguro de que quieres limpiar la conversación?")
    ) {
      setMessages([
        {
          role: "assistant",
          content:
            "¡Hola! 👋 Soy tu tutor de **Algoritmos y Estructuras de Datos**.\n\n¿Qué tema quieres repasar hoy?",
        },
      ]);
    }
  };

  const handleSuggestionClick = (text) => {
    handleSendMessage(text);
  };

  const showSuggestions = messages.length === 1 && !isLoading;
  const charCount = userInput.length;
  const maxChars = 500;

  return (
    <div className="chat-container">
      <header className="chat-header">
        <div className="header-content">
          <Sparkles className="header-icon" size={24} />
          <h1>Algoritmos y Estructuras de Datos I</h1>
        </div>
        <button
          onClick={handleClearChat}
          className="clear-button"
          title="Limpiar conversación"
        >
          <RefreshCw size={18} />
        </button>
      </header>

      <main className="chat-messages">
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`message ${
              msg.role === "user" ? "user-message" : "assistant-message"
            }`}
          >
            <div className="message-avatar">
              {msg.role === "assistant" ? "🤖" : "👤"}
            </div>
            <div className="message-content">
              {msg.role === "assistant" ? (
                <MarkdownMessage content={msg.content} />
              ) : (
                msg.content
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="message assistant-message">
            <div className="message-avatar">🤖</div>
            <div className="message-content">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}

        {showSuggestions && (
          <div className="suggestions-container">
            <p className="suggestions-title">Temas sugeridos:</p>
            <div className="suggestions-grid">
              {suggestions.map((suggestion, index) => {
                const Icon = suggestion.icon;
                return (
                  <button
                    key={index}
                    onClick={() => handleSuggestionClick(suggestion.text)}
                    className="suggestion-chip"
                    style={{ "--chip-color": suggestion.color }}
                  >
                    <Icon size={18} />
                    <span>{suggestion.text}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </main>

      <footer className="chat-input-container">
        <div className="input-wrapper">
          <textarea
            ref={textareaRef}
            className="chat-input"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Escribe tu pregunta aquí..."
            disabled={isLoading}
            rows="1"
            maxLength={maxChars}
          />
          <div className="input-footer">
            <span
              className={`char-counter ${
                charCount > maxChars * 0.9 ? "warning" : ""
              }`}
            >
              {charCount}/{maxChars}
            </span>
          </div>
        </div>
        <button
          onClick={() => handleSendMessage()}
          disabled={isLoading || !userInput.trim()}
          className="send-button"
        >
          <Send size={20} />
        </button>
      </footer>
    </div>
  );
}

export default App;
