const dotenv = require('dotenv');
dotenv.config({ debug: false });
const { existsSync, mkdirSync, readFileSync, writeFileSync } = require("fs");
const { format } = require("date-fns");
const { ptBR } = require("date-fns/locale");


const LAST_ID_FILE = "./lastEmailId.txt";

const ensureDir = (path) => {
    if (!existsSync(path)) mkdirSync(path);
};

const getLastEmailId = () =>
    existsSync(LAST_ID_FILE) ? readFileSync(LAST_ID_FILE, "utf8").trim() : null;

const saveLastEmailId = (id) =>
    writeFileSync(LAST_ID_FILE, id, "utf8");

const formatDate = (date) =>
    format(new Date(date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });

module.exports = {
    ensureDir,
    getLastEmailId,
    saveLastEmailId,
    formatDate
};
