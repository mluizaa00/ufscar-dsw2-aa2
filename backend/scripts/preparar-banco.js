const fs = require('fs')
const path = require('path')

const raiz = path.join(__dirname, '..')
const banco = path.join(raiz, 'db.json')
const semente = path.join(raiz, 'seed.json')
const forcar = process.argv.includes('--reset')

// O json-server grava no db.json; o seed.json fica intacto para poder resetar com npm run reset
if (forcar || !fs.existsSync(banco)) {
  fs.copyFileSync(semente, banco)
  console.log(forcar ? 'Banco restaurado a partir do seed.json' : 'Banco criado a partir do seed.json')
}
