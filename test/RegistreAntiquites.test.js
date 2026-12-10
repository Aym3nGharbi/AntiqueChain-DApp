const { expect } = require("chai"); const { ethers } = require("hardhat");
describe("RegistreAntiquites", function () {
  let r, expert, owner, other, buyer; const args=["Coupe", "Carthage", "IIIe siècle", "Description", "https://image", "https://source"];
  beforeEach(async()=>{[expert,owner,other,buyer]=await ethers.getSigners(); r=await (await ethers.getContractFactory("RegistreAntiquites")).deploy();});
  async function add(to=owner){return r.enregistrerObjet(...args,await to.getAddress());}
  it("désigne le déployeur expert et refuse un non-expert",async()=>{expect(await r.expert()).eq(await expert.getAddress()); await expect(r.connect(other).enregistrerObjet(...args,await owner.getAddress())).to.be.revertedWith("Seul l'expert peut enregistrer un objet");});
  it("certifie avec historique",async()=>{await add(); const o=await r.consulterObjet(1), h=await r.consulterHistorique(1); expect(o.proprietaire).eq(await owner.getAddress()); expect(h[0].typeEvenement).eq("CERTIFICATION");});
  it("bloque les actions d'un non-propriétaire",async()=>{await add(); await expect(r.connect(other).transfererPropriete(1,await buyer.getAddress())).to.be.revertedWith("Seul le proprietaire peut effectuer cette action"); await expect(r.connect(other).mettreEnVente(1,1)).to.be.revertedWith("Seul le proprietaire peut effectuer cette action"); await expect(r.connect(other).retirerDeLaVente(1)).to.be.revertedWith("Seul le proprietaire peut effectuer cette action");});
  it("conserve l'historique lors d'un transfert",async()=>{await add(); await r.connect(owner).transfererPropriete(1,await buyer.getAddress()); const h=await r.consulterHistorique(1); expect(h.length).eq(2); expect(h[0].typeEvenement).eq("CERTIFICATION"); expect(h[1].typeEvenement).eq("TRANSFERT");});
  it("gère une vente et son paiement",async()=>{await add(); const prix=ethers.parseEther("0.5"); await expect(r.connect(buyer).acheter(1,{value:prix})).to.be.revertedWith("Objet non en vente"); await r.connect(owner).mettreEnVente(1,prix); await expect(r.connect(buyer).acheter(1,{value:1n})).to.be.revertedWith("Montant incorrect"); await expect(r.connect(owner).acheter(1,{value:prix})).to.be.revertedWith("Le proprietaire ne peut pas acheter son objet"); await expect(r.connect(buyer).acheter(1,{value:prix})).to.changeEtherBalances([owner,buyer],[prix,-prix]); const o=await r.consulterObjet(1),h=await r.consulterHistorique(1); expect(o.proprietaire).eq(await buyer.getAddress()); expect(h[1].typeEvenement).eq("VENTE"); expect(h[1].prix).eq(prix);});
  it("offre les lectures publiques",async()=>{await add(); expect((await r.listerObjets()).length).eq(1); expect((await r.consulterObjet(1)).nom).eq("Coupe");});
  it("valide le nom et le propriétaire initial", async () => {
    await expect(r.enregistrerObjet("", ...args.slice(1), await owner.getAddress())).to.be.revertedWith("Le nom est obligatoire");
    await expect(r.enregistrerObjet(...args, ethers.ZeroAddress)).to.be.revertedWith("Proprietaire invalide");
    expect(await r.nombreObjets()).eq(0);
  });
  it("rejette les identifiants inexistants", async () => {
    await expect(r.consulterObjet(0)).to.be.revertedWith("Objet inexistant");
    await expect(r.consulterHistorique(1)).to.be.revertedWith("Objet inexistant");
    await expect(r.connect(owner).mettreEnVente(1, 1)).to.be.revertedWith("Objet inexistant");
    await expect(r.connect(buyer).acheter(1)).to.be.revertedWith("Objet inexistant");
  });
  it("émet les événements de certification, annonce et retrait", async () => {
    const ownerAddress = await owner.getAddress();
    await expect(add()).to.emit(r, "ObjetEnregistre").withArgs(1, ownerAddress, args[0]);
    await expect(r.connect(owner).mettreEnVente(1, 12)).to.emit(r, "MiseEnVente").withArgs(1, 12);
    await expect(r.connect(owner).retirerDeLaVente(1)).to.emit(r, "RetraitDeVente").withArgs(1);
    const o = await r.consulterObjet(1); expect(o.enVente).eq(false); expect(o.prix).eq(0);
  });
  it("valide les transferts et annule une annonce lors du transfert", async () => {
    await add(); const ownerAddress = await owner.getAddress(), buyerAddress = await buyer.getAddress();
    await expect(r.connect(owner).transfererPropriete(1, ethers.ZeroAddress)).to.be.revertedWith("Proprietaire invalide");
    await expect(r.connect(owner).transfererPropriete(1, ownerAddress)).to.be.revertedWith("Transfert vers soi-meme interdit");
    await r.connect(owner).mettreEnVente(1, 12);
    await expect(r.connect(owner).transfererPropriete(1, buyerAddress)).to.emit(r, "ProprieteTransferee").withArgs(1, ownerAddress, buyerAddress);
    const o = await r.consulterObjet(1); expect(o.proprietaire).eq(buyerAddress); expect(o.enVente).eq(false); expect(o.prix).eq(0);
  });
  it("rejette les prix nuls et le retrait d'une annonce absente", async () => {
    await add();
    await expect(r.connect(owner).mettreEnVente(1, 0)).to.be.revertedWith("Le prix doit etre superieur a zero");
    await expect(r.connect(owner).retirerDeLaVente(1)).to.be.revertedWith("Objet non en vente");
  });
  it("émet l'événement de vente et met à jour le registre", async () => {
    await add(); const price = 42n; const seller = await owner.getAddress(), purchaser = await buyer.getAddress();
    await r.connect(owner).mettreEnVente(1, price);
    await expect(r.connect(buyer).acheter(1, { value: price })).to.emit(r, "ObjetVendu").withArgs(1, seller, purchaser, price);
    const o = await r.consulterObjet(1), h = await r.consulterHistorique(1);
    expect(o.proprietaire).eq(purchaser); expect(o.enVente).eq(false); expect(o.prix).eq(0);
    expect(h.length).eq(2); expect(h[1].de).eq(seller); expect(h[1].vers).eq(purchaser); expect(h[1].prix).eq(price);
  });
});
