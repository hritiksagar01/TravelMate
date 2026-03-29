const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/flight', require('./routes/flight'));
app.use('/api/hotel', require('./routes/hotel'));
app.use('/api/package', require('./routes/package'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

