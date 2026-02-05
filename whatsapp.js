const { Client, LocalAuth } = require("whatsapp-web.js");
const qrcode = require("qrcode-terminal");
const { startEmailListener } = require("./src/services/getEmails");

// ================= CONFIG =================
const DESTINO = "559991874103@c.us"; // ajuste
// ==========================================

// Inicializa cliente WhatsApp
const whatsapp = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  },
});

// Escanear o QRcode
whatsapp.on("qr", (qr) => {
  console.log("📲 Escaneie o QR Code:");
  qrcode.generate(qr, { small: true });
});

// QRcode lido com sucesso
whatsapp.on("ready", () => {
  console.log("✅ WhatsApp conectado com sucesso!");

  startEmailListener(handleEmail);
});

// ================= EMAIL → WHATSAPP =================
async function handleEmail(email) {
  console.log("📧 Novo email recebido");

  // 1. Monta o texto base (removendo links longos do resumo para não poluir)
  const resumoTexto = email.text?.replace(/(https?:\/\/[^\s]+)/g, '[link]').substring(0, 500);

  const mensagem =
    `📧 *Novo Email Recebido*\n\n` +
    `*Assunto:* ${email.subject}\n\n` +
    `*De:* ${email.from}\n\n` +
    `*Data/Horário:* ${email.date}\n\n` +
    `*Conteúdo:* \n${resumoTexto || "Sem conteúdo de texto..."}`;

  await whatsapp.sendMessage(DESTINO, mensagem);
  console.log("📤 Mensagem enviada para WhatsApp");
}

// Inicializa
whatsapp.initialize();
