const fs = require('fs');
const path = require('path');

function findAndReplace(dir, searchRegex, replacement) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      findAndReplace(fullPath, searchRegex, replacement);
    } else if (fullPath.endsWith('.js') || fullPath.endsWith('.jsx')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      if (searchRegex.test(content)) {
        content = content.replace(searchRegex, replacement);
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log(`Updated ${fullPath}`);
      }
    }
  }
}

const targetDir = path.join(__dirname, 'client', 'src');
const search = /https:\/\/ecomerceapplication\.onrender\.com/g;
const replace = 'http://localhost:5000';

console.log('Starting replacement...');
findAndReplace(targetDir, search, replace);
console.log('Done.');
