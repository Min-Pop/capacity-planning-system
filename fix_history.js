const fs = require('fs');

let content = fs.readFileSync('src/routes/upload-real.js', 'utf8');

// 找到并替换初始化代码
content = content.replace(
    /weekMap\[week\] = \{\s*weekNumber: week,\s*count: 0,\s*huizhou: 0,\s*liyang: 0,/g,
    `weekMap[week] = {
                weekNumber: week,
                projectsCount: 0,
                huizhouCount: 0,
                liyangCount: 0,`
);

// 替换统计增量代码
content = content.replace(/weekMap\[week\]\.count\+\+;/g, 'weekMap[week].projectsCount++;');
content = content.replace(/weekMap\[week\]\.huizhou\+\+;/g, 'weekMap[week].huizhouCount++;');
content = content.replace(/weekMap\[week\]\.liyang\+\+;/g, 'weekMap[week].liyangCount++;');

// 清理可能重复的旧字段
content = content.replace(/,\s*count: 0/g, '');
content = content.replace(/,\s*huizhou: 0/g, '');
content = content.replace(/,\s*liyang: 0/g, '');
content = content.replace(/weekMap\[week\]\.count = weekMap\[week\]\.projectsCount;\n/g, '');
content = content.replace(/weekMap\[week\]\.huizhou = weekMap\[week\]\.huizhouCount;\n/g, '');
content = content.replace(/weekMap\[week\]\.liyang = weekMap\[week\]\.liyangCount;\n/g, '');

fs.writeFileSync('src/routes/upload-real.js', content);
console.log('History API fixed!');
