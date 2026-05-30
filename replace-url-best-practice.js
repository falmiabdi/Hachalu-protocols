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
// We need to catch both `http://localhost:5000/api/` and "http://localhost:5000/api/" 
// Because the original URLs were probably in backticks, e.g. `https://ecomerceapplication.onrender.com/api/...`
// The previous script replaced it directly, so now it's `http://localhost:5000/api/...`

const search = /http:\/\/localhost:5000/g;
const replace = '${import.meta.env.VITE_API_URL}';

console.log('Starting best practice replacement...');
findAndReplace(targetDir, search, replace);
console.log('Done.');
