const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const network = await hre.ethers.provider.getNetwork();
  if (hre.network.name !== "localhost" || network.chainId !== 31337n) {
    throw new Error("Ce script de démonstration est réservé au réseau Hardhat local.");
  }
  const deployments = JSON.parse(fs.readFileSync(path.join(__dirname, "../frontend/src/deployments.json"), "utf8"));
  const address = deployments["31337"]?.address;
  if (!hre.ethers.isAddress(address || "") || await hre.ethers.provider.getCode(address) === "0x") {
    throw new Error("Contrat local introuvable : exécutez npm run deploy avant le seed.");
  }
  const [expert, p1, p2, p3] = await hre.ethers.getSigners();
  const c = await hre.ethers.getContractAt("RegistreAntiquites", address, expert);
  if (await c.nombreObjets() !== 0n) throw new Error("Seed annulé : le registre local contient déjà des objets.");
  const objets = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/objets.json"), "utf8"));
  const owners = [p1, p2, p3];
  for (let i = 0; i < objets.length; i++) {
    const o = objets[i];
    await (await c.enregistrerObjet(o.nom, o.origine, o.epoque, o.description, o.imageUrl, o.sourceUrl, await owners[i % owners.length].getAddress())).wait();
  }
  await (await c.connect(p1).transfererPropriete(1, await p2.getAddress())).wait();
  await (await c.connect(p3).mettreEnVente(3, hre.ethers.parseEther("0.5"))).wait();
  await (await c.connect(p2).mettreEnVente(2, hre.ethers.parseEther("0.2"))).wait();
  await (await c.connect(p3).acheter(2, { value: hre.ethers.parseEther("0.2") })).wait();
  console.log(`${objets.length} objets et historique de démonstration enregistrés.`);
}
main().catch(error => { console.error(error.message || error); process.exitCode = 1; });
