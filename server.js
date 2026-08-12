const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

const dataPath = path.join(__dirname, 'public', 'data', 'kotoba.json');
let globalWords = [];

const loadGlobalData = () => {
    try {
        if (fs.existsSync(dataPath)) {
            globalWords = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
        }
    } catch (err) {
        console.error("Gagal membaca kotoba.json", err);
    }
};

const shuffleArray = (array) => {
    let shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
};

app.get('/api/metadata', (req, res) => {
    loadGlobalData();
    const wordsPerDay = 10;
    const totalDays = Math.ceil(globalWords.length / wordsPerDay) || 1;
    res.json({ totalDays, totalWords: globalWords.length });
});

app.get('/api/words/:day', (req, res) => {
    loadGlobalData();
    const day = parseInt(req.params.day) || 1;
    let limit = req.query.limit;
    
    const startIndex = (day - 1) * 10;
    let endIndex = startIndex + 10;

    if (limit === '20') endIndex = startIndex + 20;
    if (limit === 'all') endIndex = globalWords.length;

    const dayWords = globalWords.slice(startIndex, endIndex);
    res.json(dayWords);
});

app.post('/api/generate-games', (req, res) => {
    const { words } = req.body;
    if (!words || words.length === 0) return res.status(400).json({ error: 'Kosakata kosong' });

    const matchJp = shuffleArray(words.map(w => ({ id: w.jp, text: w.jp, type: 'jp' })));
    const matchId = shuffleArray(words.map(w => ({ id: w.jp, text: w.arti, type: 'id' })));

    const recallQuestions = shuffleArray(words).map(w => {
        const isJpQuestion = Math.random() > 0.5;
        return {
            question: isJpQuestion ? w.jp : w.arti,
            answer: isJpQuestion ? w.arti.toLowerCase() : w.jp,
            hint: isJpQuestion ? 'Ketik arti bahasa Indonesia' : 'Ketik menggunakan Hiragana/Kanji',
            originalWord: w
        };
    });

    const quizQuestions = shuffleArray(words).map(w => {
        const isJpQuestion = Math.random() > 0.5;
        const correctAnswer = isJpQuestion ? w.arti : w.jp;
        
        let options = [correctAnswer];
        let wrongPool = shuffleArray(globalWords.filter(x => x.jp !== w.jp));

        for (let i = 0; i < 3 && i < wrongPool.length; i++) {
            options.push(isJpQuestion ? wrongPool[i].arti : wrongPool[i].jp);
        }
        
        return {
            question: isJpQuestion ? w.jp : w.arti,
            options: shuffleArray(options),
            answer: correctAnswer,
            originalWord: w
        };
    });

    res.json({
        matching: { jp: matchJp, id: matchId },
        recall: recallQuestions,
        quiz: quizQuestions
    });
});

app.get('/study', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'study.html'));
});

app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
});