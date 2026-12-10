import 'dotenv/config';
import app from './app.js';

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
    console.log(`Thesora API running on port ${PORT}`);
});