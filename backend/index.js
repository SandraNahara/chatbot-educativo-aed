const express = require("express");
const axios = require("axios");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const API_KEY = process.env.GOOGLE_GEMINI_API_KEY;
const USE_GEMINI = !!API_KEY;
const MODEL = "gemini-2.5-flash"; // Modelo actual y estable

// Verificación inicial
if (USE_GEMINI) {
  console.log(
    "✅ Google Gemini configurado correctamente (usando API directa)."
  );
} else {
  console.log("⚠️ No se encontró GOOGLE_GEMINI_API_KEY. Usando modo mock.");
}

const USE_MOCK = !USE_GEMINI;

const SYSTEM_PROMPT = `Eres un experto profesor de Algoritmos y Estructuras de Datos I para Ingeniería Informática.

ESTILO DE RESPUESTAS OBLIGATORIO (usa Markdown para formato claro):
- Siempre estructura tus respuestas en SECCIONES con encabezados (# o ##).
- Usa listas bullet (-) para características o ejemplos.
- Usa numeración (1., 2.) para pasos o procesos.
- Incluye código en bloques (python o java) para ejemplos prácticos.
- Sé gradual: explica simple primero, luego profundiza.
- Termina con una PREGUNTA de seguimiento (ej. "¿Quieres un ejemplo en código?").
- Mantén respuestas concisas (200-400 palabras), en español, amigable y educativo.

Temas clave: Complejidad (Big O), arrays/listas/pilas/colas, búsqueda/ordenamiento, recursividad, árboles binarios.

Ejemplo de estructura para explicar "Big O":
## Definición
Big O describe la eficiencia...

## Ejemplos Comunes
- O(1): Acceso a array...
- O(n): Búsqueda lineal...

## Analogía
Como el tiempo de cocción...

## Pregunta
¿Te ayudo con un ejemplo?`;

// Función para llamar a Gemini directamente con axios
// Función para llamar a Gemini directamente con axios (con mejor manejo de errores)
const callGemini = async (prompt, maxTokens = 1024) => {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

  const payload = {
    contents: [
      {
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.7,
      topP: 0.8,
      maxOutputTokens: maxTokens,
    },
    safetySettings: [
      {
        category: "HARM_CATEGORY_HARASSMENT",
        threshold: "BLOCK_MEDIUM_AND_ABOVE",
      },
    ],
  };

  try {
    const response = await axios.post(url, payload, {
      headers: { "Content-Type": "application/json" },
    });

    // DEBUG: Loggea la estructura de la respuesta para ver qué devuelve (puedes remover después)
    console.log(
      "🔍 Respuesta de Gemini (debug):",
      JSON.stringify(response.data, null, 2)
    );

    const data = response.data;

    // Verificar si hay error en la respuesta
    if (data.error) {
      throw new Error(
        `Error de API: ${data.error.message || "Desconocido"}. Código: ${
          data.error.code
        }`
      );
    }

    // Verificar si hay candidatos válidos
    if (!data.candidates || data.candidates.length === 0) {
      throw new Error(
        "Gemini no generó contenido. Posibles causas: prompt vacío, límites de uso, o clave API inválida."
      );
    }

    const candidate = data.candidates[0];
    if (
      !candidate.content ||
      !candidate.content.parts ||
      candidate.content.parts.length === 0
    ) {
      throw new Error("Respuesta de Gemini sin partes de contenido válidas.");
    }

    const text = candidate.content.parts[0].text;
    if (!text || text.trim() === "") {
      throw new Error("Gemini generó contenido vacío.");
    }

    return text.trim();
  } catch (error) {
    // Manejo detallado de errores HTTP
    if (error.response) {
      const status = error.response.status;
      const errorData = error.response.data;
      console.error("❌ Error HTTP en Gemini:", status, errorData);

      if (status === 400) {
        throw new Error(
          "Solicitud inválida (verifica el prompt o payload). Detalles: " +
            (errorData.error?.message || "JSON mal formado")
        );
      } else if (status === 401 || status === 403) {
        throw new Error(
          "Clave API inválida o sin permisos. Verifica GOOGLE_GEMINI_API_KEY en .env"
        );
      } else if (status === 429) {
        throw new Error(
          "Límite de uso excedido (demasiadas solicitudes). Espera unos minutos o usa modo mock"
        );
      } else if (status === 404) {
        throw new Error(
          "Modelo no encontrado. Verifica el nombre del modelo (gemini-2.5-flash)"
        );
      } else {
        throw new Error(
          `Error ${status}: ${errorData.error?.message || error.message}`
        );
      }
    } else if (error.request) {
      throw new Error(
        "No se pudo conectar a la API de Gemini (verifica internet o clave API)"
      );
    } else {
      console.error("❌ Error en callGemini:", error.message);
      throw new Error("Error interno en Gemini: " + error.message);
    }
  }
};

// Endpoint para el chat general
app.post("/api/chat", async (req, res) => {
  try {
    const { message, conversationHistory = [] } = req.body;

    if (USE_MOCK) {
      let mockReply = "¡Hola! Te explico: ";
      const lowerMsg = message.toLowerCase();
      if (lowerMsg.includes("big o") || lowerMsg.includes("complejidad")) {
        mockReply +=
          "Big O mide la eficiencia algorítmica. O(1): constante, O(n): lineal, O(n²): cuadrático. Ejemplo: búsqueda lineal es O(n). ¿Ejemplo en código?";
      } else if (lowerMsg.includes("pila") || lowerMsg.includes("stack")) {
        mockReply +=
          "Pila (LIFO): Último en entrar, primero en salir. Python: lista con append() y pop(). Ejemplo: validar paréntesis.";
      } else if (lowerMsg.includes("cola") || lowerMsg.includes("queue")) {
        mockReply +=
          "Cola (FIFO): Primero en entrar, primero en salir. Python: collections.deque(). Ejemplo: simular una fila.";
      } else if (lowerMsg.includes("recursividad")) {
        mockReply +=
          "Recursión: función se llama a sí misma. Base case evita infinito. Ejemplo Fibonacci: def fib(n): if n <= 1: return n; return fib(n-1) + fib(n-2).";
      } else if (lowerMsg.includes("ordenamiento")) {
        mockReply +=
          "Algoritmos como Bubble Sort (O(n²)) o Quick Sort (O(n log n)). ¿Cuál quieres implementar?";
      } else {
        mockReply += `Sobre "${message}": Es un tema fundamental. Te recomiendo empezar con la teoría básica. ¿Más detalles?`;
      }
      return res.json({ reply: mockReply, success: true });
    }

    // Construir prompt con historial (últimos 5 mensajes para no exceder límites)
    // Construir prompt con historial (últimos 5 mensajes)
    let fullPrompt = SYSTEM_PROMPT + "\n\nContexto de conversación reciente:\n";
    conversationHistory.slice(-5).forEach((msg) => {
      fullPrompt +=
        msg.role === "user"
          ? `Usuario: ${msg.content}\n`
          : `Asistente: ${msg.content}\n`;
    });
    fullPrompt += `\nUsuario actual: ${message}\n\nInstrucciones adicionales para esta respuesta:\n- Usa estructura clara con encabezados y listas.\n- Incluye al menos un ejemplo práctico si aplica.\n- Mantén el formato Markdown para que sea legible en el chat.\n\nAsistente (responde siguiendo el estilo):`;

    const reply = await callGemini(fullPrompt, 800);
    res.json({ reply, success: true });
  } catch (error) {
    console.error("Error en /api/chat:", error.message);
    res.status(500).json({
      reply:
        "¡Ups! Error temporal. Te doy una explicación básica: El tema es importante en algoritmos. ¿Puedes reformular tu pregunta?",
      success: false,
    });
  }
});

// Endpoint para generar ejercicios
app.post("/api/generate-exercise", async (req, res) => {
  try {
    const { tema, dificultad = "facil" } = req.body;

    if (USE_MOCK) {
      const mockExercises = {
        ordenamiento: {
          titulo: "Bubble Sort Básico",
          tema: "Ordenamiento",
          dificultad: dificultad.toUpperCase(),
          enunciado: "Implementa Bubble Sort para ordenar un array ascendente.",
          ejemplo_entrada: "[64, 34, 25, 12, 22, 11, 90]",
          ejemplo_salida: "[11, 12, 22, 25, 34, 64, 90]",
          pista:
            "Compara pares adyacentes y cámbialos si están desordenados. Repite hasta no haber cambios.",
        },
        búsqueda: {
          titulo: "Búsqueda Lineal",
          tema: "Búsqueda",
          dificultad: dificultad.toUpperCase(),
          enunciado:
            "Implementa búsqueda lineal para encontrar un elemento en un array no ordenado.",
          ejemplo_entrada: "Array: [10, 20, 30, 40], Buscar: 30",
          ejemplo_salida: "Encontrado en índice 2",
          pista:
            "Recorre el array desde el inicio hasta encontrar el elemento o llegar al final.",
        },
        recursividad: {
          titulo: "Factorial Recursivo",
          tema: "Recursividad",
          dificultad: dificultad.toUpperCase(),
          enunciado: "Calcula el factorial de n usando recursión.",
          ejemplo_entrada: "n = 5",
          ejemplo_salida: "120 (5*4*3*2*1)",
          pista: "Caso base: factorial(0) = 1. Recursivo: n * factorial(n-1).",
        },
        "listas enlazadas": {
          titulo: "Inserción en Lista Enlazada",
          tema: "Listas Enlazadas",
          dificultad: dificultad.toUpperCase(),
          enunciado:
            "Inserta un nuevo nodo al final de una lista enlazada simple.",
          ejemplo_entrada: "Lista: 1 -> 3 -> 5, Insertar: 7",
          ejemplo_salida: "1 -> 3 -> 5 -> 7",
          pista: "Recorre hasta el último nodo y ajusta el puntero 'next'.",
        },
        "árboles binarios": {
          titulo: "Inserción en Árbol Binario de Búsqueda",
          tema: "Árboles Binarios",
          dificultad: dificultad.toUpperCase(),
          enunciado: "Inserta un valor en un BST manteniendo el orden.",
          ejemplo_entrada: "BST: 50 (raíz), Insertar: 30",
          ejemplo_salida: "30 (izquierda de 50)",
          pista: "Si valor < raíz, ve izquierda; si >, ve derecha. Recursivo.",
        },
      };
      const exercise = mockExercises[tema] || mockExercises.búsqueda;
      return res.json({ success: true, exercise });
    }

    // Prompt para generar ejercicio (estructurado para JSON)
    const exercisePrompt = `Genera UN ejercicio práctico de Algoritmos/Estructuras de Datos sobre "${tema}" (dificultad: ${dificultad}).

Responde SOLO con JSON válido en UNA LÍNEA (sin texto extra):
{
  "titulo": "Título corto y descriptivo",
  "tema": "${tema}",
  "dificultad": "${dificultad.toUpperCase()}",
  "enunciado": "Descripción clara y ordenada del problema (usa numeración si hay pasos, 2-4 oraciones, en español). Incluye qué implementar y por qué.",
  "ejemplo_entrada": "Ejemplo de input (formato código: ej. array = [3,1,4] o n=5).",
  "ejemplo_salida": "Output esperado (formato claro: ej. [1,3,4] o 120).",
  "pista": "Sugerencia breve y estructurada (usa 1-2 bullets si ayuda, sin spoilear)."
}`;

    const replyContent = await callGemini(exercisePrompt, 512);

    // Extraer JSON de la respuesta (Gemini a veces añade texto, pero con el prompt estricto debería ser limpio)
    let exerciseJson;
    const jsonMatch = replyContent.match(/\{[\s\S]*?\}/);
    if (jsonMatch) {
      exerciseJson = JSON.parse(jsonMatch[0]);
    } else {
      // Fallback: Parsear manualmente o usar respuesta como enunciado
      exerciseJson = {
        titulo: `Ejercicio de ${tema}`,
        tema,
        dificultad: dificultad.toUpperCase(),
        enunciado: replyContent,
        ejemplo_entrada: "Ejemplo input",
        ejemplo_salida: "Ejemplo output",
        pista: "Piensa en la lógica paso a paso.",
      };
    }

    res.json({ success: true, exercise: exerciseJson });
  } catch (error) {
    console.error("Error en /api/generate-exercise:", error.message);
    // Fallback mock
    res.json({
      success: true,
      exercise: {
        titulo: `Ejercicio de ${tema}`,
        tema,
        dificultad: dificultad.toUpperCase(),
        enunciado: `Implementa un algoritmo básico para ${tema}.`,
        ejemplo_entrada: "Ejemplo input",
        ejemplo_salida: "Ejemplo output",
        pista: "Piensa en la lógica paso a paso.",
      },
    });
  }
});

// Endpoint de salud
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    aiProvider: USE_GEMINI ? "gemini (directo)" : "mock",
    mockMode: USE_MOCK ? "Activado" : "Desactivado",
    model: MODEL,
    geminiKey: !!API_KEY,
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor backend en http://localhost:${PORT}`);
  console.log(`📚 Chatbot listo`);
  console.log(`🤖 Provider: ${USE_GEMINI ? "gemini" : "mock"}`);
  console.log(`📝 Modelo: ${MODEL}`);
  if (USE_MOCK) console.log("🔧 Modo Mock activado (prueba sin IA real)");
});

module.exports = app;
