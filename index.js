const express = require('express');
const puppeteer = require('puppeteer');
const app = express();
const PORT = process.env.PORT || 3000;

app.get('/get', async (req, res) => {
    const videoUrl = req.query.url; // link do voe.sx
    if (!videoUrl) return res.status(400).send({ error: "Brak URL" });

    let browser;
    try {
        browser = await puppeteer.launch({
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });
        const page = await browser.newPage();
        let cleanLink = null;

        // Blokujemy reklamy i skrypty śledzące, żeby było szybciej
        await page.setRequestInterception(true);
        page.on('request', (req) => {
            const type = req.resourceType();
            if (['image', 'font', 'stylesheet'].includes(type)) req.abort();
            else req.continue();
        });

        // Nasłuchujemy na link wideo
        page.on('response', response => {
            const url = response.url();
            if (url.includes('.m3u8')) cleanLink = url;
        });

        await page.goto(videoUrl, { waitUntil: 'networkidle2', timeout: 30000 });
        await page.click('body'); // Udajemy kliknięcie, by wywołać player
        
        if (cleanLink) {
            res.json({ streamUrl: cleanLink });
        } else {
            res.status(404).json({ error: "Nie znaleziono strumienia" });
        }
    } catch (e) {
        res.status(500).json({ error: e.message });
    } finally {
        if (browser) await browser.close();
    }
});

app.listen(PORT, () => console.log(`Bot działa na porcie ${PORT}`));