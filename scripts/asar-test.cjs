const fs = require('node:fs')
const root = process.argv[2]
console.log('exists=' + fs.existsSync(root))
try {
  console.log('entries=' + JSON.stringify(fs.readdirSync(root).slice(0, 20)))
} catch (error) {
  console.log('readdir error=' + error.message)
}
const file = process.argv[3]
if (file) {
  try {
    console.log('stat=' + JSON.stringify(fs.statSync(file)))
    console.log('head=' + fs.readFileSync(file, 'utf8').slice(0, 200))
  } catch (error) {
    console.log('file error=' + error.message)
  }
}
