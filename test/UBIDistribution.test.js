const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("UBIDistribution", function () {
    let ubiDistribution;
    let owner, admin, beneficiary1, beneficiary2, beneficiary3, verifier, user;
    
    const ONE_DAY = 24 * 60 * 60;
    const DISTRIBUTION_AMOUNT = ethers.parseEther("10");
    const DISTRIBUTION_PERIOD = 7 * ONE_DAY; // Weekly
    const PROGRAM_FUNDING = ethers.parseEther("100"); // Reduced from 1000
    
    beforeEach(async function () {
        [owner, admin, beneficiary1, beneficiary2, beneficiary3, verifier, user] = await ethers.getSigners();
        
        const UBIDistribution = await ethers.getContractFactory("UBIDistribution");
        ubiDistribution = await UBIDistribution.deploy();
    });
    
    describe("Deployment", function () {
        it("Should set the right owner", async function () {
            expect(await ubiDistribution.owner()).to.equal(owner.address);
        });
        
        it("Should initialize with zero programs", async function () {
            expect(await ubiDistribution.totalPrograms()).to.equal(0);
        });
        
        it("Should initialize with zero beneficiaries", async function () {
            expect(await ubiDistribution.totalBeneficiaries()).to.equal(0);
        });
        
        it("Should initialize with default platform fee", async function () {
            expect(await ubiDistribution.platformFeePercent()).to.equal(100); // 1%
        });
    });
    
    describe("Program Management", function () {
        it("Should create a program successfully", async function () {
            const tx = await ubiDistribution.createProgram(
                "Basic Income Program",
                "Weekly UBI for community members",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, // Equal distribution
                1, // Basic verification required
                100, // Max 100 beneficiaries
                { value: PROGRAM_FUNDING }
            );
            
            await expect(tx)
                .to.emit(ubiDistribution, "ProgramCreated");
            
            expect(await ubiDistribution.totalPrograms()).to.equal(1);
            
            const program = await ubiDistribution.getProgram(1);
            expect(program.name).to.equal("Basic Income Program");
            expect(program.admin).to.equal(owner.address);
            expect(program.distributionAmount).to.equal(DISTRIBUTION_AMOUNT);
            expect(program.distributionPeriod).to.equal(DISTRIBUTION_PERIOD);
            expect(program.totalFunding).to.equal(PROGRAM_FUNDING);
            expect(program.status).to.equal(0); // Active
        });
        
        it("Should reject program with invalid amount", async function () {
            await expect(
                ubiDistribution.createProgram(
                    "Test Program",
                    "Description",
                    ethers.parseEther("0.005"), // Too low
                    DISTRIBUTION_PERIOD,
                    0, 0, 100,
                    { value: PROGRAM_FUNDING }
                )
            ).to.be.revertedWith("Amount too low");
        });
        
        it("Should reject program with short period", async function () {
            await expect(
                ubiDistribution.createProgram(
                    "Test Program",
                    "Description",
                    DISTRIBUTION_AMOUNT,
                    12 * 60 * 60, // 12 hours - too short
                    0, 0, 100,
                    { value: PROGRAM_FUNDING }
                )
            ).to.be.revertedWith("Period too short");
        });
        
        it("Should fund an existing program", async function () {
            await ubiDistribution.createProgram(
                "Test Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, 0, 100,
                { value: PROGRAM_FUNDING }
            );
            
            const additionalFunding = ethers.parseEther("50"); // Reduced from 500
            await expect(
                ubiDistribution.connect(user).fundProgram(1, { value: additionalFunding })
            )
                .to.emit(ubiDistribution, "ProgramFunded");
            
            const program = await ubiDistribution.getProgram(1);
            expect(program.totalFunding).to.equal(PROGRAM_FUNDING + additionalFunding);
        });
        
        it("Should update program status", async function () {
            await ubiDistribution.createProgram(
                "Test Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, 0, 100,
                { value: PROGRAM_FUNDING }
            );
            
            await expect(ubiDistribution.updateProgramStatus(1, 1)) // Paused
                .to.emit(ubiDistribution, "ProgramStatusUpdated")
                .withArgs(1, 1);
            
            const program = await ubiDistribution.getProgram(1);
            expect(program.status).to.equal(1); // Paused
        });
        
        it("Should reject status update from non-admin", async function () {
            await ubiDistribution.createProgram(
                "Test Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, 0, 100,
                { value: PROGRAM_FUNDING }
            );
            
            await expect(
                ubiDistribution.connect(user).updateProgramStatus(1, 1)
            ).to.be.revertedWith("Not program admin");
        });
        
        it("Should update program settings", async function () {
            await ubiDistribution.createProgram(
                "Test Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, 0, 100,
                { value: PROGRAM_FUNDING }
            );
            
            const newAmount = ethers.parseEther("15");
            const newPeriod = 14 * ONE_DAY;
            
            await ubiDistribution.updateProgramSettings(1, newAmount, newPeriod);
            
            const program = await ubiDistribution.getProgram(1);
            expect(program.distributionAmount).to.equal(newAmount);
            expect(program.distributionPeriod).to.equal(newPeriod);
        });
        
        it("Should withdraw program funds by admin", async function () {
            await ubiDistribution.createProgram(
                "Test Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, 0, 100,
                { value: PROGRAM_FUNDING }
            );
            
            const withdrawAmount = ethers.parseEther("100");
            const initialBalance = await ethers.provider.getBalance(owner.address);
            
            await ubiDistribution.withdrawProgramFunds(1, withdrawAmount);
            
            const program = await ubiDistribution.getProgram(1);
            expect(program.totalFunding).to.equal(PROGRAM_FUNDING - withdrawAmount);
        });
    });
    
    describe("Beneficiary Registration", function () {
        it("Should register a beneficiary", async function () {
            await expect(
                ubiDistribution.connect(beneficiary1).registerBeneficiary(
                    "John Doe",
                    "QmHash123",
                    "john@example.com"
                )
            )
                .to.emit(ubiDistribution, "BeneficiaryRegistered");
            
            expect(await ubiDistribution.totalBeneficiaries()).to.equal(1);
            
            const beneficiaryData = await ubiDistribution.getBeneficiary(beneficiary1.address);
            expect(beneficiaryData.name).to.equal("John Doe");
            expect(beneficiaryData.status).to.equal(0); // Pending
            expect(beneficiaryData.verificationLevel).to.equal(0); // None
        });
        
        it("Should reject duplicate registration", async function () {
            await ubiDistribution.connect(beneficiary1).registerBeneficiary(
                "John Doe",
                "QmHash123",
                "john@example.com"
            );
            
            await expect(
                ubiDistribution.connect(beneficiary1).registerBeneficiary(
                    "John Doe",
                    "QmHash123",
                    "john@example.com"
                )
            ).to.be.revertedWith("Already registered");
        });
        
        it("Should reject empty name", async function () {
            await expect(
                ubiDistribution.connect(beneficiary1).registerBeneficiary(
                    "",
                    "QmHash123",
                    "john@example.com"
                )
            ).to.be.revertedWith("Name required");
        });
        
        it("Should update beneficiary weight", async function () {
            await ubiDistribution.connect(beneficiary1).registerBeneficiary(
                "John Doe",
                "QmHash123",
                "john@example.com"
            );
            
            await ubiDistribution.updateBeneficiaryWeight(beneficiary1.address, 150);
            
            const beneficiaryData = await ubiDistribution.getBeneficiary(beneficiary1.address);
            expect(beneficiaryData.weight).to.equal(150);
        });
        
        it("Should update beneficiary tier", async function () {
            await ubiDistribution.connect(beneficiary1).registerBeneficiary(
                "John Doe",
                "QmHash123",
                "john@example.com"
            );
            
            await ubiDistribution.updateBeneficiaryTier(beneficiary1.address, 3);
            
            const beneficiaryData = await ubiDistribution.getBeneficiary(beneficiary1.address);
            expect(beneficiaryData.tier).to.equal(3);
        });
    });
    
    describe("Verifier System", function () {
        it("Should register a verifier", async function () {
            await expect(
                ubiDistribution.connect(verifier).registerVerifier(
                    "ID Verification Inc",
                    2 // Advanced level
                )
            )
                .to.emit(ubiDistribution, "VerifierRegistered")
                .withArgs(verifier.address, "ID Verification Inc", 2);
            
            const verifierData = await ubiDistribution.getVerifier(verifier.address);
            expect(verifierData.organization).to.equal("ID Verification Inc");
            expect(verifierData.maxLevel).to.equal(2);
            expect(verifierData.isActive).to.equal(false); // Not activated yet
        });
        
        it("Should activate verifier", async function () {
            await ubiDistribution.connect(verifier).registerVerifier(
                "ID Verification Inc",
                2
            );
            
            await ubiDistribution.setVerifierStatus(verifier.address, true);
            
            const verifierData = await ubiDistribution.getVerifier(verifier.address);
            expect(verifierData.isActive).to.equal(true);
        });
        
        it("Should verify a beneficiary", async function () {
            // Register beneficiary
            await ubiDistribution.connect(beneficiary1).registerBeneficiary(
                "John Doe",
                "QmHash123",
                "john@example.com"
            );
            
            // Register and activate verifier
            await ubiDistribution.connect(verifier).registerVerifier(
                "ID Verification Inc",
                2
            );
            await ubiDistribution.setVerifierStatus(verifier.address, true);
            
            // Verify beneficiary
            await expect(
                ubiDistribution.connect(verifier).verifyBeneficiary(
                    beneficiary1.address,
                    1 // Basic level
                )
            )
                .to.emit(ubiDistribution, "BeneficiaryVerified");
            
            const beneficiaryData = await ubiDistribution.getBeneficiary(beneficiary1.address);
            expect(beneficiaryData.verificationLevel).to.equal(1);
            expect(beneficiaryData.status).to.equal(1); // Active
        });
        
        it("Should reject verification from inactive verifier", async function () {
            await ubiDistribution.connect(beneficiary1).registerBeneficiary(
                "John Doe",
                "QmHash123",
                "john@example.com"
            );
            
            await ubiDistribution.connect(verifier).registerVerifier(
                "ID Verification Inc",
                2
            );
            
            await expect(
                ubiDistribution.connect(verifier).verifyBeneficiary(
                    beneficiary1.address,
                    1
                )
            ).to.be.revertedWith("Verifier not active");
        });
    });
    
    describe("Program Enrollment", function () {
        beforeEach(async function () {
            // Create program
            await ubiDistribution.createProgram(
                "Test Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, // Equal
                1, // Basic verification required
                100,
                { value: PROGRAM_FUNDING }
            );
            
            // Register and verify beneficiary
            await ubiDistribution.connect(beneficiary1).registerBeneficiary(
                "John Doe",
                "QmHash123",
                "john@example.com"
            );
            
            await ubiDistribution.connect(verifier).registerVerifier(
                "ID Verification Inc",
                2
            );
            await ubiDistribution.setVerifierStatus(verifier.address, true);
            
            await ubiDistribution.connect(verifier).verifyBeneficiary(
                beneficiary1.address,
                1
            );
        });
        
        it("Should enroll beneficiary in program", async function () {
            await expect(
                ubiDistribution.connect(beneficiary1).enrollInProgram(1)
            )
                .to.emit(ubiDistribution, "BeneficiaryEnrolled");
            
            const program = await ubiDistribution.getProgram(1);
            expect(program.beneficiaryCount).to.equal(1);
            
            const beneficiaries = await ubiDistribution.getProgramBeneficiaries(1);
            expect(beneficiaries[0]).to.equal(beneficiary1.address);
        });
        
        it("Should reject unverified beneficiary", async function () {
            await ubiDistribution.connect(beneficiary2).registerBeneficiary(
                "Jane Doe",
                "QmHash456",
                "jane@example.com"
            );
            
            // Beneficiary is pending (not activated), so should fail with "Beneficiary not active"
            await expect(
                ubiDistribution.connect(beneficiary2).enrollInProgram(1)
            ).to.be.revertedWith("Beneficiary not active");
        });
        
        it("Should reject duplicate enrollment", async function () {
            await ubiDistribution.connect(beneficiary1).enrollInProgram(1);
            
            await expect(
                ubiDistribution.connect(beneficiary1).enrollInProgram(1)
            ).to.be.revertedWith("Already enrolled");
        });
        
        it("Should enforce max beneficiaries limit", async function () {
            // Create program with max 1 beneficiary
            await ubiDistribution.createProgram(
                "Limited Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, 1, 1, // max 1
                { value: PROGRAM_FUNDING }
            );
            
            await ubiDistribution.connect(beneficiary1).enrollInProgram(2);
            
            // Register and verify second beneficiary
            await ubiDistribution.connect(beneficiary2).registerBeneficiary(
                "Jane Doe",
                "QmHash456",
                "jane@example.com"
            );
            await ubiDistribution.connect(verifier).verifyBeneficiary(
                beneficiary2.address,
                1
            );
            
            await expect(
                ubiDistribution.connect(beneficiary2).enrollInProgram(2)
            ).to.be.revertedWith("Program at capacity");
        });
    });
    
    describe("Distribution Execution", function () {
        beforeEach(async function () {
            // Create program
            await ubiDistribution.createProgram(
                "Test Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, // Equal
                1,
                100,
                { value: PROGRAM_FUNDING }
            );
            
            // Register, verify and enroll 3 beneficiaries
            const beneficiaries = [beneficiary1, beneficiary2, beneficiary3];
            for (let i = 0; i < beneficiaries.length; i++) {
                await ubiDistribution.connect(beneficiaries[i]).registerBeneficiary(
                    `Beneficiary ${i + 1}`,
                    `QmHash${i + 1}`,
                    `beneficiary${i + 1}@example.com`
                );
            }
            
            await ubiDistribution.connect(verifier).registerVerifier(
                "ID Verification Inc",
                2
            );
            await ubiDistribution.setVerifierStatus(verifier.address, true);
            
            for (let i = 0; i < beneficiaries.length; i++) {
                await ubiDistribution.connect(verifier).verifyBeneficiary(
                    beneficiaries[i].address,
                    1
                );
                await ubiDistribution.connect(beneficiaries[i]).enrollInProgram(1);
            }
        });
        
        it("Should execute distribution successfully", async function () {
            // Fast forward to distribution time
            await time.increase(DISTRIBUTION_PERIOD);
            
            const initialBalance1 = await ethers.provider.getBalance(beneficiary1.address);
            const initialBalance2 = await ethers.provider.getBalance(beneficiary2.address);
            const initialBalance3 = await ethers.provider.getBalance(beneficiary3.address);
            
            await expect(ubiDistribution.executeDistribution(1))
                .to.emit(ubiDistribution, "DistributionExecuted");
            
            // Check beneficiaries received payment
            expect(await ethers.provider.getBalance(beneficiary1.address))
                .to.be.gt(initialBalance1);
            expect(await ethers.provider.getBalance(beneficiary2.address))
                .to.be.gt(initialBalance2);
            expect(await ethers.provider.getBalance(beneficiary3.address))
                .to.be.gt(initialBalance3);
            
            // Check program stats updated
            const program = await ubiDistribution.getProgram(1);
            expect(program.distributionCount).to.equal(1);
            expect(program.totalDistributed).to.equal(DISTRIBUTION_AMOUNT * BigInt(3));
        });
        
        it("Should reject distribution before time", async function () {
            await expect(
                ubiDistribution.executeDistribution(1)
            ).to.be.revertedWith("Distribution period not reached");
        });
        
        it("Should reject distribution from non-admin", async function () {
            await time.increase(DISTRIBUTION_PERIOD);
            
            await expect(
                ubiDistribution.connect(user).executeDistribution(1)
            ).to.be.revertedWith("Not program admin");
        });
        
        it("Should update beneficiary stats after distribution", async function () {
            await time.increase(DISTRIBUTION_PERIOD);
            await ubiDistribution.executeDistribution(1);
            
            const beneficiaryData = await ubiDistribution.getBeneficiary(beneficiary1.address);
            expect(beneficiaryData.totalReceived).to.equal(DISTRIBUTION_AMOUNT);
            expect(beneficiaryData.distributionCount).to.equal(1);
        });
        
        it("Should accumulate platform fees", async function () {
            await time.increase(DISTRIBUTION_PERIOD);
            await ubiDistribution.executeDistribution(1);
            
            const platformFees = await ubiDistribution.platformFees();
            expect(platformFees).to.be.gt(0);
        });
        
        it("Should handle multiple distributions", async function () {
            // First distribution
            await time.increase(DISTRIBUTION_PERIOD);
            await ubiDistribution.executeDistribution(1);
            
            // Second distribution
            await time.increase(DISTRIBUTION_PERIOD);
            await ubiDistribution.executeDistribution(1);
            
            const program = await ubiDistribution.getProgram(1);
            expect(program.distributionCount).to.equal(2);
            
            const beneficiaryData = await ubiDistribution.getBeneficiary(beneficiary1.address);
            expect(beneficiaryData.distributionCount).to.equal(2);
            expect(beneficiaryData.totalReceived).to.equal(DISTRIBUTION_AMOUNT * BigInt(2));
        });
    });
    
    describe("Distribution Methods", function () {
        beforeEach(async function () {
            // Register and verify beneficiaries
            const beneficiaries = [beneficiary1, beneficiary2, beneficiary3];
            for (let i = 0; i < beneficiaries.length; i++) {
                await ubiDistribution.connect(beneficiaries[i]).registerBeneficiary(
                    `Beneficiary ${i + 1}`,
                    `QmHash${i + 1}`,
                    `beneficiary${i + 1}@example.com`
                );
            }
            
            await ubiDistribution.connect(verifier).registerVerifier(
                "ID Verification Inc",
                2
            );
            await ubiDistribution.setVerifierStatus(verifier.address, true);
            
            for (let i = 0; i < beneficiaries.length; i++) {
                await ubiDistribution.connect(verifier).verifyBeneficiary(
                    beneficiaries[i].address,
                    1
                );
            }
        });
        
        it("Should distribute equally with Equal method", async function () {
            await ubiDistribution.createProgram(
                "Equal Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, // Equal
                1, 100,
                { value: PROGRAM_FUNDING }
            );
            
            await ubiDistribution.connect(beneficiary1).enrollInProgram(1);
            await ubiDistribution.connect(beneficiary2).enrollInProgram(1);
            
            await time.increase(DISTRIBUTION_PERIOD);
            
            const balance1Before = await ethers.provider.getBalance(beneficiary1.address);
            const balance2Before = await ethers.provider.getBalance(beneficiary2.address);
            
            await ubiDistribution.executeDistribution(1);
            
            const balance1After = await ethers.provider.getBalance(beneficiary1.address);
            const balance2After = await ethers.provider.getBalance(beneficiary2.address);
            
            const received1 = balance1After - balance1Before;
            const received2 = balance2After - balance2Before;
            
            expect(received1).to.equal(DISTRIBUTION_AMOUNT);
            expect(received2).to.equal(DISTRIBUTION_AMOUNT);
        });
        
        it("Should distribute by weight with Weighted method", async function () {
            await ubiDistribution.createProgram(
                "Weighted Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                1, // Weighted
                1, 100,
                { value: PROGRAM_FUNDING }
            );
            
            // Set different weights
            await ubiDistribution.updateBeneficiaryWeight(beneficiary1.address, 100);
            await ubiDistribution.updateBeneficiaryWeight(beneficiary2.address, 200);
            
            await ubiDistribution.connect(beneficiary1).enrollInProgram(1);
            await ubiDistribution.connect(beneficiary2).enrollInProgram(1);
            
            await time.increase(DISTRIBUTION_PERIOD);
            
            const balance1Before = await ethers.provider.getBalance(beneficiary1.address);
            const balance2Before = await ethers.provider.getBalance(beneficiary2.address);
            
            await ubiDistribution.executeDistribution(1);
            
            const balance1After = await ethers.provider.getBalance(beneficiary1.address);
            const balance2After = await ethers.provider.getBalance(beneficiary2.address);
            
            const received1 = balance1After - balance1Before;
            const received2 = balance2After - balance2Before;
            
            // Beneficiary2 should receive twice as much
            expect(received2).to.be.approximately(received1 * BigInt(2), ethers.parseEther("0.1"));
        });
        
        it("Should distribute by tier with Tiered method", async function () {
            await ubiDistribution.createProgram(
                "Tiered Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                2, // Tiered
                1, 100,
                { value: PROGRAM_FUNDING }
            );
            
            // Set different tiers
            await ubiDistribution.updateBeneficiaryTier(beneficiary1.address, 1);
            await ubiDistribution.updateBeneficiaryTier(beneficiary2.address, 5);
            
            await ubiDistribution.connect(beneficiary1).enrollInProgram(1);
            await ubiDistribution.connect(beneficiary2).enrollInProgram(1);
            
            await time.increase(DISTRIBUTION_PERIOD);
            
            const balance1Before = await ethers.provider.getBalance(beneficiary1.address);
            const balance2Before = await ethers.provider.getBalance(beneficiary2.address);
            
            await ubiDistribution.executeDistribution(1);
            
            const balance1After = await ethers.provider.getBalance(beneficiary1.address);
            const balance2After = await ethers.provider.getBalance(beneficiary2.address);
            
            const received1 = balance1After - balance1Before;
            const received2 = balance2After - balance2Before;
            
            // Beneficiary2 should receive significantly more (tier 5 vs tier 1)
            expect(received2).to.be.gt(received1);
        });
    });
    
    describe("Admin Functions", function () {
        it("Should update platform fee", async function () {
            await expect(ubiDistribution.updatePlatformFee(200)) // 2%
                .to.emit(ubiDistribution, "PlatformFeeUpdated")
                .withArgs(200);
            
            expect(await ubiDistribution.platformFeePercent()).to.equal(200);
        });
        
        it("Should reject excessive platform fee", async function () {
            await expect(
                ubiDistribution.updatePlatformFee(600) // 6%
            ).to.be.revertedWith("Fee cannot exceed 5%");
        });
        
        it("Should withdraw platform fees", async function () {
            // Create and execute distribution to accumulate fees
            await ubiDistribution.createProgram(
                "Test Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, 1, 100,
                { value: PROGRAM_FUNDING }
            );
            
            await ubiDistribution.connect(beneficiary1).registerBeneficiary(
                "John Doe",
                "QmHash123",
                "john@example.com"
            );
            
            await ubiDistribution.connect(verifier).registerVerifier(
                "ID Verification Inc",
                2
            );
            await ubiDistribution.setVerifierStatus(verifier.address, true);
            await ubiDistribution.connect(verifier).verifyBeneficiary(
                beneficiary1.address,
                1
            );
            await ubiDistribution.connect(beneficiary1).enrollInProgram(1);
            
            await time.increase(DISTRIBUTION_PERIOD);
            await ubiDistribution.executeDistribution(1);
            
            const platformFees = await ubiDistribution.platformFees();
            expect(platformFees).to.be.gt(0);
            
            const initialBalance = await ethers.provider.getBalance(owner.address);
            await ubiDistribution.withdrawPlatformFees();
            
            expect(await ubiDistribution.platformFees()).to.equal(0);
        });
        
        it("Should suspend beneficiary", async function () {
            await ubiDistribution.connect(beneficiary1).registerBeneficiary(
                "John Doe",
                "QmHash123",
                "john@example.com"
            );
            
            await ubiDistribution.suspendBeneficiary(
                beneficiary1.address,
                "Verification issue"
            );
            
            const beneficiaryData = await ubiDistribution.getBeneficiary(beneficiary1.address);
            expect(beneficiaryData.status).to.equal(2); // Suspended
        });
        
        it("Should reactivate beneficiary", async function () {
            await ubiDistribution.connect(beneficiary1).registerBeneficiary(
                "John Doe",
                "QmHash123",
                "john@example.com"
            );
            
            await ubiDistribution.suspendBeneficiary(
                beneficiary1.address,
                "Verification issue"
            );
            
            await ubiDistribution.reactivateBeneficiary(beneficiary1.address);
            
            const beneficiaryData = await ubiDistribution.getBeneficiary(beneficiary1.address);
            expect(beneficiaryData.status).to.equal(1); // Active
        });
    });
    
    describe("View Functions", function () {
        it("Should get program details", async function () {
            await ubiDistribution.createProgram(
                "Test Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, 1, 100,
                { value: PROGRAM_FUNDING }
            );
            
            const program = await ubiDistribution.getProgram(1);
            expect(program.name).to.equal("Test Program");
            expect(program.exists).to.equal(true);
        });
        
        it("Should get contract statistics", async function () {
            await ubiDistribution.createProgram(
                "Test Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, 1, 100,
                { value: PROGRAM_FUNDING }
            );
            
            await ubiDistribution.connect(beneficiary1).registerBeneficiary(
                "John Doe",
                "QmHash123",
                "john@example.com"
            );
            
            const stats = await ubiDistribution.getStats();
            expect(stats._totalPrograms).to.equal(1);
            expect(stats._totalBeneficiaries).to.equal(1);
        });
        
        it("Should check if beneficiary can receive distribution", async function () {
            await ubiDistribution.createProgram(
                "Test Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, 1, 100,
                { value: PROGRAM_FUNDING }
            );
            
            await ubiDistribution.connect(beneficiary1).registerBeneficiary(
                "John Doe",
                "QmHash123",
                "john@example.com"
            );
            
            await ubiDistribution.connect(verifier).registerVerifier(
                "ID Verification Inc",
                2
            );
            await ubiDistribution.setVerifierStatus(verifier.address, true);
            await ubiDistribution.connect(verifier).verifyBeneficiary(
                beneficiary1.address,
                1
            );
            await ubiDistribution.connect(beneficiary1).enrollInProgram(1);
            
            // Should be false before distribution time
            expect(
                await ubiDistribution.canReceiveDistribution(1, beneficiary1.address)
            ).to.equal(false);
            
            // Should be true after distribution time
            await time.increase(DISTRIBUTION_PERIOD);
            expect(
                await ubiDistribution.canReceiveDistribution(1, beneficiary1.address)
            ).to.equal(true);
        });
    });
    
    describe("Edge Cases", function () {
        it("Should handle program running out of funds", async function () {
            const smallFunding = ethers.parseEther("22"); // Only enough for 2 distributions (with fees)
            await ubiDistribution.createProgram(
                "Test Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, 1, 100,
                { value: smallFunding }
            );
            
            await ubiDistribution.connect(beneficiary1).registerBeneficiary(
                "John Doe",
                "QmHash123",
                "john@example.com"
            );
            
            await ubiDistribution.connect(verifier).registerVerifier(
                "ID Verification Inc",
                2
            );
            await ubiDistribution.setVerifierStatus(verifier.address, true);
            await ubiDistribution.connect(verifier).verifyBeneficiary(
                beneficiary1.address,
                1
            );
            await ubiDistribution.connect(beneficiary1).enrollInProgram(1);
            
            // First distribution
            await time.increase(DISTRIBUTION_PERIOD);
            await ubiDistribution.executeDistribution(1);
            
            // Second distribution
            await time.increase(DISTRIBUTION_PERIOD);
            await ubiDistribution.executeDistribution(1);
            
            // Program should be out of funds
            const program = await ubiDistribution.getProgram(1);
            expect(program.status).to.equal(3); // OutOfFunds
        });
        
        it("Should handle empty beneficiary list", async function () {
            await ubiDistribution.createProgram(
                "Test Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, 1, 100,
                { value: PROGRAM_FUNDING }
            );
            
            await time.increase(DISTRIBUTION_PERIOD);
            
            await expect(
                ubiDistribution.executeDistribution(1)
            ).to.be.revertedWith("No beneficiaries enrolled");
        });
        
        it("Should skip suspended beneficiaries in distribution", async function () {
            await ubiDistribution.createProgram(
                "Test Program",
                "Description",
                DISTRIBUTION_AMOUNT,
                DISTRIBUTION_PERIOD,
                0, 1, 100,
                { value: PROGRAM_FUNDING }
            );
            
            // Register and enroll two beneficiaries
            await ubiDistribution.connect(beneficiary1).registerBeneficiary(
                "Beneficiary 1",
                "QmHash1",
                "b1@example.com"
            );
            await ubiDistribution.connect(beneficiary2).registerBeneficiary(
                "Beneficiary 2",
                "QmHash2",
                "b2@example.com"
            );
            
            await ubiDistribution.connect(verifier).registerVerifier(
                "ID Verification Inc",
                2
            );
            await ubiDistribution.setVerifierStatus(verifier.address, true);
            await ubiDistribution.connect(verifier).verifyBeneficiary(beneficiary1.address, 1);
            await ubiDistribution.connect(verifier).verifyBeneficiary(beneficiary2.address, 1);
            
            await ubiDistribution.connect(beneficiary1).enrollInProgram(1);
            await ubiDistribution.connect(beneficiary2).enrollInProgram(1);
            
            // Suspend one beneficiary
            await ubiDistribution.suspendBeneficiary(beneficiary1.address, "Test");
            
            await time.increase(DISTRIBUTION_PERIOD);
            
            const balance1Before = await ethers.provider.getBalance(beneficiary1.address);
            const balance2Before = await ethers.provider.getBalance(beneficiary2.address);
            
            await ubiDistribution.executeDistribution(1);
            
            // Suspended beneficiary should not receive payment
            expect(await ethers.provider.getBalance(beneficiary1.address))
                .to.equal(balance1Before);
            
            // Active beneficiary should receive payment
            expect(await ethers.provider.getBalance(beneficiary2.address))
                .to.be.gt(balance2Before);
        });
    });
});
