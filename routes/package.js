const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const axios = require('axios');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const GAS_URL = 'https://script.google.com/macros/s/AKfycbxkZonoYDVcW_MKHro8ESK1W-1AyYu8MuCBP_g-T6CPgmzNa1BCrp5TPEC-UPXC2d6NOQ/exec';

// Fetch data from Google Apps Script
async function fetchCSVData(query = '') {
  try {
    const response = await axios.get(`${GAS_URL}?query=${encodeURIComponent(query)}`);
    const result = response.data;
    return Array.isArray(result) ? result : (result.data || []);
  } catch (error) {
    console.error('CSV fetch error:', error.message);
    return [];
  }
}

// Read local CSV file
function readLocalCSV(filename) {
  return new Promise((resolve) => {
    const results = [];
    const filePath = path.join(__dirname, '..', 'public', filename);
    
    if (!fs.existsSync(filePath)) {
      console.warn(`CSV not found: ${filePath}`);
      resolve([]);
      return;
    }

    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => results.push(row))
      .on('end', () => resolve(results))
      .on('error', () => resolve([]));
  });
}

router.post('/ai-package', async (req, res) => {
  try {
    const { keywords } = req.body;
    if (!keywords || !process.env.GEMINI_API_KEY) {
      return res.status(400).json({ error: 'Keywords and GEMINI_API_KEY required' });
    }

    // Fetch flights and hotels from GAS, places from local CSV
    const [flights, hotels, places] = await Promise.all([
      fetchCSVData('flights'),
      fetchCSVData('hotels'),
      readLocalCSV('places.csv')
    ]);

    console.log(`Data: ${flights.length} flights, ${hotels.length} hotels, ${places.length} places`);

    // Build summaries
    const flightSummary = flights.length > 0
      ? flights.slice(0, 20).map(f => `${f.airline || f.name || ''} ${f.from || f.dep_city || ''}-${f.to || f.arrival_city || ''} ₹${f.price || ''}`).join('; ')
      : 'IndiGo Delhi-Goa ₹4500; Air India Mumbai-Manali ₹6200; SpiceJet Bangalore-Jaipur ₹3800; Vistara Delhi-Mumbai ₹2600; GoAir Delhi-Kolkata ₹2500; AirIndia Delhi-Chennai ₹2000; SpiceJet Lucknow-Bangalore ₹2600';

    const hotelSummary = hotels.length > 0
      ? hotels.slice(0, 20).map(h => `${h.hotelname || h.name || ''} ${h.location || ''} ₹${h.price || ''} type:${h.type || 'general'}`).join('; ')
      : 'Taj Beach Resort Goa ₹24000 type:beach; Mountain View Inn Manali ₹3500 type:mountain; The Urban Hotel Jaipur ₹14000 type:urban; Novotel Goa ₹24000 type:beach';

    const placesSummary = places.slice(0, 40).map(p =>
      `${p.name} (${p.city}) ₹${p.ticket_price} type:${p.type} ${p.duration_hours}h`
    ).join('; ');

    const prompt = `You are a travel agent. Create 1-3 complete travel packages based on keywords: "${keywords}".

AVAILABLE DATA:
Flights: ${flightSummary}
Hotels: ${hotelSummary}
Places to visit: ${placesSummary}

RULES:
- Match hotel type and places type to the mood/scene keyword (beach, mountain, adventure, relax, urban, historical)
- Budget: low<10000, medium 10000-25000, high>25000
- Each package MUST include 2-3 places/attractions at the destination city
- totalPrice = flight price + hotel price + sum of all place ticket prices
- Only pick places that are in the SAME CITY as the hotel destination

Respond with JSON: {"packages": [{"packageName": "str", "flight": {"airline":"str","from":"str","to":"str","price":0}, "hotel": {"name":"str","location":"str","price":0,"rooms":1}, "places": [{"name":"str","ticketPrice":0,"type":"str","duration":"str"}], "totalPrice":0, "rationale": "str"}]}`;

    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash',
      generationConfig: {
        responseMimeType: 'application/json',
      },
    });

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    console.log('Gemini response:', responseText.substring(0, 300));

    let parsed;
    try {
      parsed = JSON.parse(responseText);
    } catch {
      parsed = { packages: [] };
    }

    // Handle multiple response shapes
    let recommendations;
    if (Array.isArray(parsed)) {
      recommendations = parsed;
    } else if (parsed.packages && Array.isArray(parsed.packages)) {
      recommendations = parsed.packages;
    } else if (parsed.recommendations && Array.isArray(parsed.recommendations)) {
      recommendations = parsed.recommendations;
    } else {
      const arrays = Object.values(parsed).filter(v => Array.isArray(v));
      recommendations = arrays.length > 0 ? arrays[0] : [];
    }

    console.log(`Returning ${recommendations.length} recommendations`);

    res.json({ recommendations, keywords });
  } catch (error) {
    console.error('AI Package error:', error.message || error);
    res.status(500).json({ error: 'Failed to generate recommendations', details: error.message });
  }
});

module.exports = router;
