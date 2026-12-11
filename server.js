const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

const loadDataBySource = (source) => {
    const fileName = source === 'kotoba2' ? 'kotoba2.json' : 'kotoba.json';
    const filePath = path.join(__dirname, 'public', 'data', fileName);
    try {
        if (fs.existsSync(filePath)) {
            const raw = fs.readFileSync(filePath, 'utf8').trim();
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        }
    } catch (err) {
        console.error(`Gagal membaca ${fileName}`, err);
    }
    return [];
};

const hasKanji = (str) => /[\u4E00-\u9FFF\u3400-\u4DBF々]/.test(str || '');

const romajiToHiragana = (romaji) => {
    if (!romaji) return '';
    const s = romaji.toLowerCase()
        .replace(/ā/g, 'aa').replace(/ī/g, 'ii').replace(/ū/g, 'uu').replace(/ē/g, 'ee').replace(/ō/g, 'ou')
        .replace(/[~～・、。,\-\s]/g, '');

    const table = {
        ltsu: 'っ', xtsu: 'っ',
        kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ',
        gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ',
        sha: 'しゃ', shu: 'しゅ', sho: 'しょ', sya: 'しゃ', syu: 'しゅ', syo: 'しょ',
        ja: 'じゃ', ju: 'じゅ', jo: 'じょ', jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ', zya: 'じゃ', zyu: 'じゅ', zyo: 'じょ',
        cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ', cya: 'ちゃ', cyu: 'ちゅ', cyo: 'ちょ',
        nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ',
        hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ',
        bya: 'びゃ', byu: 'びゅ', byo: 'びょ',
        pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ',
        mya: 'みゃ', myu: 'みゅ', myo: 'みょ',
        rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ',
        shi: 'し', chi: 'ち', tsu: 'つ',
        fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ',
        ti: 'てぃ', di: 'でぃ', du: 'どぅ', tu: 'とぅ',
        wi: 'うぃ', we: 'うぇ', wo: 'を',
        va: 'ゔぁ', vi: 'ゔぃ', vu: 'ゔ', ve: 'ゔぇ', vo: 'ゔぉ',
        ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ',
        ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご',
        sa: 'さ', si: 'し', su: 'す', se: 'せ', so: 'そ',
        za: 'ざ', zi: 'じ', ji: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
        ta: 'た', te: 'て', to: 'と',
        da: 'だ', de: 'で', do: 'ど', dzu: 'づ',
        na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
        ha: 'は', hi: 'ひ', fu: 'ふ', hu: 'ふ', he: 'へ', ho: 'ほ',
        ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ',
        pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
        ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も',
        ya: 'や', yu: 'ゆ', yo: 'よ',
        ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ',
        wa: 'わ', nn: 'ん',
        a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お'
    };

    let out = '';
    let idx = 0;
    while (idx < s.length) {
        if (s[idx] === "'") { idx++; continue; }
        if (s[idx] === 'n') {
            if (s[idx + 1] === "'") { out += 'ん'; idx += 2; continue; }
            if (s[idx + 1] === 'n' && !/[aiueoy]/.test(s[idx + 2] || '')) { out += 'ん'; idx += 2; continue; }
            if (!s[idx + 1] || !/[aiueoy]/.test(s[idx + 1])) { out += 'ん'; idx++; continue; }
        }
        if (s[idx] === 'm' && /[bpm]/.test(s[idx + 1] || '')) {
            out += 'ん'; idx++; continue;
        }
        if (s.slice(idx, idx + 3) === 'tch') {
            out += 'っ'; idx++; continue;
        }
        if (s[idx] === s[idx + 1] && /[bcdfghjklmpqrstvwxz]/.test(s[idx])) {
            out += 'っ'; idx++; continue;
        }
        let matched = false;
        for (const len of [4, 3, 2, 1]) {
            const chunk = s.slice(idx, idx + len);
            if (table[chunk]) {
                out += table[chunk];
                idx += len;
                matched = true;
                break;
            }
        }
        if (!matched) {
            out += s[idx];
            idx++;
        }
    }
    return out;
};

const deriveFurigana = (w) => {
    if (w.furigana) return w.furigana;
    let hira = romajiToHiragana(w.romaji);
    const jp = w.jp || '';
    if (jp.includes('づ')) hira = hira.replace(/ず(?=き|け)/g, 'づ');
    if (jp.includes('を') && !hira.includes('を') && /\so\s/i.test(w.romaji || '')) {
        hira = romajiToHiragana((w.romaji || '').replace(/\so\s/gi, ' wo '));
    }
    return hira;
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
    const words = loadDataBySource(req.query.source);
    const wordsPerDay = 10;
    const totalDays = words.length === 0 ? 0 : Math.ceil(words.length / wordsPerDay);
    res.json({ totalDays, totalWords: words.length });
});

app.get('/api/words/:day', (req, res) => {
    const words = loadDataBySource(req.query.source);
    const day = parseInt(req.params.day) || 1;
    let limit = req.query.limit;
    
    const startIndex = (day - 1) * 10;
    let endIndex = startIndex + 10;

    if (limit === '20') endIndex = startIndex + 20;
    if (limit === 'all') endIndex = words.length;

    const dayWords = words.slice(startIndex, endIndex);
    res.json(dayWords);
});

app.post('/api/generate-games', (req, res) => {
    const { words, source } = req.body;
    if (!words || words.length === 0) return res.status(400).json({ error: 'Kosakata kosong' });

    const poolWords = loadDataBySource(source);

    const matchJp = shuffleArray(words.map(w => ({ id: w.jp, text: w.jp, type: 'jp' })));
    const matchId = shuffleArray(words.map(w => ({ id: w.jp, text: w.arti, type: 'id' })));

    const recallQuestions = shuffleArray(words).map(w => {
        const isKanji = hasKanji(w.jp);
        const furigana = deriveFurigana(w);
        const cleanRomaji = (w.romaji || '').toLowerCase();
        return {
            question: w.jp,
            mode: isKanji ? 'furigana' : 'romaji',
            answer: isKanji ? furigana : cleanRomaji,
            furigana,
            romaji: cleanRomaji,
            hint: isKanji ? 'Ketik Furigana (Hiragana)' : 'Ketik Romaji (huruf kecil)',
            originalWord: w
        };
    });

    const takeWords = (count, cursorRef) => {
        const picked = [];
        while (picked.length < count && words.length > 0) {
            if (cursorRef.idx >= cursorRef.pool.length) {
                cursorRef.pool = shuffleArray(words);
                cursorRef.idx = 0;
            }
            const candidate = cursorRef.pool[cursorRef.idx++];
            if (words.length >= count && picked.some(p => p.jp === candidate.jp)) {
                continue;
            }
            picked.push(candidate);
        }
        return picked;
    };

    const buildQuizQuestion = (w, quizType) => {
        const getValue = (item) => {
            if (quizType === 'arti') return item.arti;
            if (quizType === 'romaji') return (item.romaji || '').toLowerCase();
            return item.jp;
        };

        const question = quizType === 'jp' ? w.arti : w.jp;
        const correctAnswer = getValue(w);
        const hint = quizType === 'arti'
            ? 'Tebak Arti Bahasa Indonesia'
            : quizType === 'romaji'
                ? 'Tebak Cara Baca (Romaji)'
                : 'Tebak Bahasa Jepang (JP)';

        const options = [correctAnswer];
        const distractorSource = poolWords.length >= 4 ? poolWords : words;
        const wrongPool = shuffleArray(distractorSource.filter(x => x.jp !== w.jp));

        for (let i = 0; i < wrongPool.length && options.length < 4; i++) {
            const val = getValue(wrongPool[i]);
            if (val && !options.includes(val)) {
                options.push(val);
            }
        }

        return {
            quizType,
            hint,
            question,
            options: shuffleArray(options),
            answer: correctAnswer,
            originalWord: w
        };
    };

    const quizCursor = { pool: shuffleArray(words), idx: 0 };
    const artiWords = takeWords(5, quizCursor);
    const romajiWords = takeWords(5, quizCursor);
    const jpWords = takeWords(5, quizCursor);

    const quizQuestions = [
        ...artiWords.map(w => buildQuizQuestion(w, 'arti')),
        ...romajiWords.map(w => buildQuizQuestion(w, 'romaji')),
        ...jpWords.map(w => buildQuizQuestion(w, 'jp'))
    ];

    res.json({
        matching: { jp: matchJp, id: matchId },
        recall: recallQuestions,
        quiz: quizQuestions
    });
});

app.get('/minna2', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'minna2.html'));
});

app.get('/game', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'game.html'));
});

app.get('/study', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'study.html'));
});

app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
});