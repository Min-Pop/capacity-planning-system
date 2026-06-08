const fs = require('fs');
const bcrypt = require('bcryptjs');
const hash = bcrypt.hashSync('123456', 10);

function replacePasswords(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    content = content.replace(/password: '[^']+'/g, () => "password: '" + hash + "'");
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Updated', filePath);
}

replacePasswords('src/models/database.js');
replacePasswords('data/db.json');
