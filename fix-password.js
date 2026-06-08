const db = require('./src/models/database');
const bcrypt = require('bcryptjs');

async function fixPassword() {
    const hash = await bcrypt.hash('123456', 10);
    console.log('Generated hash:', hash);
    
    const user = db.getUserByUsername('admin');
    if (user) {
        db.updateUser(user.id, { password: hash });
        console.log('Password updated for admin');
        
        // Verify
        const updated = db.getUserByUsername('admin');
        console.log('New password hash:', updated.password);
        
        const isValid = await bcrypt.compare('123456', updated.password);
        console.log('Verify result:', isValid);
    }
}

fixPassword().catch(console.error);
