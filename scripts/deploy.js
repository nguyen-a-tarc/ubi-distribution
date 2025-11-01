const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("\n🚀 Starting UBI Distribution deployment on Celo...\n");

    const [deployer] = await hre.ethers.getSigners();
    const network = await hre.ethers.provider.getNetwork();
    
    console.log("📋 Deployment Details:");
    console.log("  Network:", network.name);
    console.log("  Chain ID:", network.chainId.toString());
    console.log("  Deployer:", deployer.address);
    
    const balance = await hre.ethers.provider.getBalance(deployer.address);
    console.log("  Balance:", hre.ethers.formatEther(balance), "CELO\n");

    if (balance === 0n) {
        console.error("❌ Error: Deployer account has no balance!");
        console.log("\n💡 Get testnet CELO from:");
        console.log("   https://faucet.celo.org");
        process.exit(1);
    }

    console.log("📦 Deploying UBIDistribution contract...");
    
    const UBIDistribution = await hre.ethers.getContractFactory("UBIDistribution");
    const ubiDistribution = await UBIDistribution.deploy();
    
    await ubiDistribution.waitForDeployment();
    const contractAddress = await ubiDistribution.getAddress();
    
    console.log("✅ UBIDistribution deployed to:", contractAddress);

    // Get deployment transaction details
    const deployTx = ubiDistribution.deploymentTransaction();
    console.log("   Transaction hash:", deployTx.hash);
    
    // Wait for additional confirmations
    console.log("\n⏳ Waiting for 3 confirmations...");
    await deployTx.wait(3);
    console.log("✅ Confirmations received!\n");

    // Get contract information
    const platformFee = await ubiDistribution.platformFeePercent();
    const totalPrograms = await ubiDistribution.totalPrograms();
    const totalBeneficiaries = await ubiDistribution.totalBeneficiaries();
    
    console.log("📊 Contract Information:");
    console.log("  Platform Fee:", (Number(platformFee) / 100).toFixed(2) + "%");
    console.log("  Total Programs:", totalPrograms.toString());
    console.log("  Total Beneficiaries:", totalBeneficiaries.toString());
    console.log("  Owner:", await ubiDistribution.owner());

    // Save deployment information
    const deploymentInfo = {
        network: network.name,
        chainId: network.chainId.toString(),
        contractAddress: contractAddress,
        deployer: deployer.address,
        deploymentTime: new Date().toISOString(),
        transactionHash: deployTx.hash,
        blockNumber: deployTx.blockNumber,
        platformFee: platformFee.toString(),
        verified: false
    };

    const deploymentsDir = path.join(__dirname, "..", "deployments");
    if (!fs.existsSync(deploymentsDir)) {
        fs.mkdirSync(deploymentsDir);
    }

    const filename = `ubi-distribution-${network.name}-${Date.now()}.json`;
    const filepath = path.join(deploymentsDir, filename);
    fs.writeFileSync(filepath, JSON.stringify(deploymentInfo, null, 2));
    
    console.log("\n💾 Deployment info saved to:", filename);

    // Explorer links
    const explorerUrl = network.chainId === 42220n 
        ? "https://explorer.celo.org"
        : "https://celo-alfajores.blockscout.com";
    
    console.log("\n🔍 View on Explorer:");
    console.log(`   ${explorerUrl}/address/${contractAddress}\n`);

    // Verification instructions
    console.log("📝 To verify the contract, run:");
    console.log(`   npx hardhat verify --network ${network.name} ${contractAddress}\n`);

    console.log("🎉 Deployment complete!\n");
    
    console.log("📖 Quick Start Guide:");
    console.log("  1. Register as beneficiary:");
    console.log(`     registerBeneficiary("Your Name", "QmIPFSHash", "contact@email.com")`);
    console.log("\n  2. Create UBI program:");
    console.log(`     createProgram("Program Name", "Description", distributionAmount, period, method, verificationLevel, maxBeneficiaries)`);
    console.log("\n  3. Enroll in program:");
    console.log(`     enrollInProgram(programId)`);
    console.log("\n  4. Execute distributions:");
    console.log(`     executeDistribution(programId)\n`);

    return {
        contractAddress,
        deploymentInfo
    };
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("\n❌ Deployment failed:");
        console.error(error);
        process.exit(1);
    });
