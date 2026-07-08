const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const root = path.resolve(__dirname, "..");
  const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const config = packageJson.escrow;

  if (!config || !config.contractName) {
    throw new Error("Missing escrow.contractName in package.json.");
  }

  const [deployer] = await hre.ethers.getSigners();
  if (!deployer) {
    throw new Error("Set DEPLOYER_PRIVATE_KEY in .env before deploying.");
  }

  const factory = await hre.ethers.getContractFactory(config.contractName);
  const contract = await factory.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  const tx = contract.deploymentTransaction();
  const network = await hre.ethers.provider.getNetwork();

  const deployment = {
    project: config.displayName,
    contract: config.contractName,
    network: "Bohr / BOT Chain Testnet",
    chainId: Number(network.chainId),
    deployer: deployer.address,
    address,
    transactionHash: tx ? tx.hash : null,
    explorerAddress: `https://scan.bohr.life/address/${address}`,
    explorerTransaction: tx ? `https://scan.bohr.life/tx/${tx.hash}` : null,
    deployedAt: new Date().toISOString()
  };

  const deploymentsDir = path.join(root, "deployments");
  fs.mkdirSync(deploymentsDir, { recursive: true });
  fs.writeFileSync(path.join(deploymentsDir, "bohr-testnet.json"), `${JSON.stringify(deployment, null, 2)}\n`);

  console.log(`${deployment.project} deployed`);
  console.log(`Address: ${deployment.address}`);
  console.log(`Transaction: ${deployment.transactionHash}`);
  console.log(`Explorer: ${deployment.explorerAddress}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
