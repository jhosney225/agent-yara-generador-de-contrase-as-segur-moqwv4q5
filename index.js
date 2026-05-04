
```javascript
import Anthropic from "@anthropic-ai/sdk";
import crypto from "crypto";
import readline from "readline";

const client = new Anthropic();

// Calculate entropy of a password
function calculateEntropy(password) {
  const charsets = {
    lowercase: /[a-z]/,
    uppercase: /[A-Z]/,
    digits: /[0-9]/,
    special: /[^a-zA-Z0-9]/,
  };

  let poolSize = 0;
  if (charsets.lowercase.test(password)) poolSize += 26;
  if (charsets.uppercase.test(password)) poolSize += 26;
  if (charsets.digits.test(password)) poolSize += 10;
  if (charsets.special.test(password)) poolSize += 32;

  const entropy = password.length * Math.log2(poolSize);
  return {
    entropy: entropy.toFixed(2),
    poolSize,
    strength: getStrengthLevel(entropy),
  };
}

// Determine password strength level
function getStrengthLevel(entropy) {
  if (entropy < 30) return "Muy débil";
  if (entropy < 50) return "Débil";
  if (entropy < 80) return "Moderado";
  if (entropy < 120) return "Fuerte";
  return "Muy fuerte";
}

// Generate random password
function generatePassword(length, options = {}) {
  const lowercase = "abcdefghijklmnopqrstuvwxyz";
  const uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const digits = "0123456789";
  const special = "!@#$%^&*()_+-=[]{}|;:,.<>?";

  let chars = lowercase + uppercase + digits;
  if (options.special !== false) chars += special;

  let password = "";
  const randomValues = crypto.getRandomValues(new Uint8Array(length));

  for (let i = 0; i < length; i++) {
    password += chars[randomValues[i] % chars.length];
  }

  return password;
}

// Interactive password generation with Claude
async function generatePasswordWithClaude(userRequest) {
  console.log("\n🔐 Generador de Contraseñas Seguras");
  console.log("==================================\n");
  console.log(`📝 Solicitud del usuario: "${userRequest}"\n`);

  const conversationHistory = [];

  // First turn: Ask Claude to analyze requirements
  console.log("🤖 Claude analizando los requisitos...\n");

  conversationHistory.push({
    role: "user",
    content: `El usuario solicita: "${userRequest}". 
    Analiza los requisitos para una contraseña segura y sugiere:
    1. Longitud recomendada
    2. Caracteres especiales (sí/no)
    3. Cualquier patrón específico que el usuario desee
    Responde en JSON con las claves: longitud, usar_especiales, patron_sugerido`,
  });

  const analysisResponse = await client.messages.create({
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 1024,
    messages: conversationHistory,
  });

  const analysisText =
    analysisResponse.content[0].type === "text"
      ? analysisResponse.content[0].text
      : "";
  conversationHistory.push({
    role: "assistant",
    content: analysisText,
  });

  console.log("📊 Análisis de Claude:");
  console.log(analysisText);
  console.log();

  // Parse the analysis (extract JSON)
  let passwordLength = 16;
  let useSpecial = true;
  try {
    const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const analysisData = JSON.parse(jsonMatch[0]);
      passwordLength = analysisData.longitud || 16;
      useSpecial = analysisData.usar_especiales !== false;
    }
  } catch (e) {
    console.log("⚠️ No se pudo parsear el análisis, usando valores por defecto\n");
  }

  // Second turn: Generate password and ask for validation
  console.log("🔑 Generando contraseña...\n");
  const generatedPassword = generatePassword(passwordLength, {
    special: useSpecial,
  });
  const entropyData = calculateEntropy(generatedPassword);

  conversationHistory.push({
    role: "user",
    content: `Contraseña generada: "${generatedPassword}"
    Entropía: ${entropyData.entropy} bits
    Nivel de seguridad: ${entropyData.strength}
    ¿Esta contraseña cumple con los requisitos del usuario? Proporciona un análisis de seguridad detallado.`,
  });

  const validationResponse = await client.messages.create({
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 1024,
    messages: conversationHistory,
  });

  const validationText =
    validationResponse.content[0].type === "text"
      ? validationResponse.content[0].text
      : "";
  conversationHistory.push({
    role: "assistant",
    content: validationText,
  });

  // Display results
  console.log("🔐 CONTRASEÑA GENERADA");
  console.log("====================");
  console.log(`Contraseña: ${generatedPassword}`);
  console.log(`Longitud: ${passwordLength} caracteres`);
  console.log(`Entropía: ${entropyData.entropy} bits`);
  console.log(`Nivel de seguridad: ${entropyData.strength}`);
  console.log(`Tamaño del conjunto de caracteres: ${entropyData.