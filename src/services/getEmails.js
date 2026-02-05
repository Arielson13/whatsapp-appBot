const Imap = require("imap");
const { writeFileSync } = require("fs");
const { simpleParser } = require("mailparser");
const { join } = require("path");
const { extractBase64Images } = require("./extractBase64.js");
const { ensureDir, getLastEmailId, saveLastEmailId, formatDate } = require("../helpers/index.js")
const dotenv = require('dotenv');

dotenv.config();

const EMAILS_DIR = "./emails";
const DOWNLOADS_DIR = "./downloads";
const ALLOWED_SENDER = (process.env.ALLOWED_SENDER || "arielsonsousa37@gmail.com").toLowerCase(); // e-mail emissor de mensagem

/* ---------------------- Processamento ---------------------- */
function handleAttachments(email) {
    return email.attachments.map((attachment) => {
        const filePath = join(DOWNLOADS_DIR, attachment.filename);
        writeFileSync(filePath, attachment.content);

        return {
            filename: attachment.filename,
            savedTo: filePath,
            contentId: attachment.contentId || null, // para inline images (cid)
        };
    });
}

function saveEmailToFile(emailData) {
    const filePath = join(EMAILS_DIR, `email_${Date.now()}.json`);
    writeFileSync(filePath, JSON.stringify(emailData, null, 2));
    console.log(`✅ Novo email salvo em ${filePath}`);
    return filePath;
}

/* ---------------------- Listener ---------------------- */
function startEmailListener(onNewEmail) {
    [EMAILS_DIR, DOWNLOADS_DIR].forEach(ensureDir);

    const imap = new Imap({
        user: process.env.EMAIL,
        password: process.env.PASSWORD,
        host: process.env.HOST,
        port: process.env.PORT,
        tls: true,
        tlsOptions: { rejectUnauthorized: false },
    });

    imap.once("ready", () => {
        console.log("📬 IMAP conectado. Aguardando novos e-mails...");

        imap.openBox("INBOX", false, (err, box) => {
            if (err) throw err;

            imap.on("mail", () => {
                const f = imap.seq.fetch(box.messages.total, { bodies: [""] });

                f.on("message", (msg) => {
                    let buffer = "";

                    msg.on("body", (stream) => {
                        stream.on("data", (chunk) => (buffer += chunk.toString("utf8")));
                        stream.once("end", async () => {
                            try {
                                const email = await simpleParser(buffer);

                                // Ignora emails repetidos
                                if (getLastEmailId() === email.messageId) return;

                                const sender = email.from?.value[0]?.address.toLowerCase() || "";
                                if (sender !== ALLOWED_SENDER) {
                                    console.log(`⚠️ Email ignorado de ${sender}`);
                                    return;
                                }

                                saveLastEmailId(email.messageId);

                                // Processa anexos e imagens base64
                                const attachments = [
                                    ...handleAttachments(email),
                                    ...extractBase64Images(email.html || ""),
                                ];

                                // Substitui cid no HTML por caminhos locais
                                let htmlContent = email.html || "";
                                for (const att of attachments) {
                                    if (att.contentId) {
                                        const cidPattern = new RegExp(`cid:${att.contentId}`, "g");
                                        htmlContent = htmlContent.replace(cidPattern, att.savedTo);
                                    }
                                }

                                const emailData = {
                                    id: email.messageId,
                                    subject: email.subject,
                                    from: email.from?.text,
                                    to: email.to?.text,
                                    date: formatDate(email.date),
                                    text: email.text,
                                    html: htmlContent,
                                    attachments,
                                };

                                saveEmailToFile(emailData);
                                onNewEmail(emailData);
                            } catch (err) {
                                console.error("❌ Erro ao processar email:", err);
                            }
                        });
                    });
                });
            });
        });
    });

    imap.once("error", (err) => console.error("❌ IMAP error:", err));
    imap.connect();
}

module.exports = { startEmailListener };