# UBI Distribution Platform

A comprehensive Universal Basic Income (UBI) distribution platform built on Celo blockchain, enabling automated, transparent, and efficient distribution of basic income to verified beneficiaries.

## 🌟 Features

### Core Functionality
- **Program Management**: Create and manage multiple UBI programs with customizable parameters
- **Beneficiary Registration**: Secure registration and verification system
- **Automated Distributions**: Periodic, automated distributions to enrolled beneficiaries
- **Multiple Distribution Methods**: Equal, weighted, tiered, and need-based distributions
- **Verification System**: Multi-level beneficiary verification (None, Basic, Advanced, Government)
- **Platform Governance**: Admin controls for program and beneficiary management

### Security Features
- OpenZeppelin security standards (Ownable, ReentrancyGuard)
- Multi-level verification requirements
- Program funding controls
- Emergency admin functions
- Beneficiary suspension system

### Distribution Methods
1. **Equal**: All beneficiaries receive the same amount
2. **Weighted**: Distribution based on assigned weights (1-1000)
3. **Tiered**: Distribution based on tiers (1-10), higher tiers get more
4. **Need-Based**: Custom distribution based on individual needs

## 🚀 Getting Started

### Prerequisites
- Node.js v16 or higher
- npm or yarn
- Hardhat
- Celo wallet with testnet tokens

### Installation

```bash
# Clone the repository
cd ubi-distribution

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env and add your MNEMONIC
```

### Environment Variables

```env
MNEMONIC=your twelve word seed phrase here
```

### Compile Contracts

```bash
npm run compile
```

### Run Tests

```bash
# Run all tests
npm test

# Run tests with gas reporting
npm run test:gas
```

### Deploy

```bash
# Deploy to Celo Sepolia testnet
npm run deploy:sepolia

# Deploy to Celo mainnet
npm run deploy:mainnet
```

## 💡 Usage Examples

### For Beneficiaries

#### 1. Register as Beneficiary

```javascript
await ubiDistribution.registerBeneficiary(
    "John Doe",
    "QmIPFSHashOfEncryptedID",
    "john.doe@email.com"
);
```

#### 2. Enroll in UBI Program

```javascript
// First, get verified by an authorized verifier
// Then enroll in a program
await ubiDistribution.enrollInProgram(programId);
```

#### 3. Check Your Stats

```javascript
const beneficiaryData = await ubiDistribution.getBeneficiary(yourAddress);
console.log("Total Received:", ethers.formatEther(beneficiaryData.totalReceived));
console.log("Distribution Count:", beneficiaryData.distributionCount.toString());
```

### For Program Administrators

#### 1. Create UBI Program

```javascript
const distributionAmount = ethers.parseEther("10"); // 10 CELO per beneficiary
const distributionPeriod = 7 * 24 * 60 * 60; // Weekly (in seconds)
const programFunding = ethers.parseEther("1000"); // Initial funding

await ubiDistribution.createProgram(
    "Community Basic Income",
    "Weekly UBI for verified community members",
    distributionAmount,
    distributionPeriod,
    0, // Distribution method: 0=Equal, 1=Weighted, 2=Tiered, 3=NeedBased
    1, // Verification level required: 0=None, 1=Basic, 2=Advanced, 3=Government
    100, // Max beneficiaries (0 for unlimited)
    { value: programFunding }
);
```

#### 2. Fund Existing Program

```javascript
await ubiDistribution.fundProgram(
    programId,
    { value: ethers.parseEther("500") }
);
```

#### 3. Execute Distribution

```javascript
// After the distribution period has elapsed
await ubiDistribution.executeDistribution(programId);
```

#### 4. Manage Program

```javascript
// Pause program
await ubiDistribution.updateProgramStatus(programId, 1); // 1 = Paused

// Resume program
await ubiDistribution.updateProgramStatus(programId, 0); // 0 = Active

// Update distribution settings
await ubiDistribution.updateProgramSettings(
    programId,
    newDistributionAmount,
    newDistributionPeriod
);
```

### For Verifiers

#### 1. Register as Verifier

```javascript
await ubiDistribution.registerVerifier(
    "Identity Verification Inc.",
    2 // Max verification level you can issue (0-3)
);

// Owner must activate your verifier account
```

#### 2. Verify Beneficiaries

```javascript
await ubiDistribution.verifyBeneficiary(
    beneficiaryAddress,
    1 // Verification level: 1=Basic, 2=Advanced, 3=Government
);
```

## 📊 Program Status

- **0 - Active**: Program is operational and distributing
- **1 - Paused**: Program is temporarily paused
- **2 - Closed**: Program is permanently closed
- **3 - OutOfFunds**: Program has insufficient funds

## 👥 Beneficiary Status

- **0 - Pending**: Registered but not verified
- **1 - Active**: Verified and can enroll in programs
- **2 - Suspended**: Temporarily suspended from distributions
- **3 - Removed**: Permanently removed from platform

## 🔐 Verification Levels

- **0 - None**: No verification required
- **1 - Basic**: Basic identity verification
- **2 - Advanced**: Enhanced verification with documentation
- **3 - Government**: Government-issued ID verification

## 📈 Statistics & Analytics

### Global Stats

```javascript
const stats = await ubiDistribution.getStats();
console.log("Total Programs:", stats._totalPrograms.toString());
console.log("Total Beneficiaries:", stats._totalBeneficiaries.toString());
console.log("Total Distributed:", ethers.formatEther(stats._totalDistributed));
console.log("Platform Fees:", ethers.formatEther(stats._platformFees));
```

### Program Stats

```javascript
const program = await ubiDistribution.getProgram(programId);
console.log("Beneficiary Count:", program.beneficiaryCount.toString());
console.log("Total Distributed:", ethers.formatEther(program.totalDistributed));
console.log("Distribution Count:", program.distributionCount.toString());
console.log("Available Funding:", ethers.formatEther(program.totalFunding));
```

### Check Distribution Eligibility

```javascript
const canReceive = await ubiDistribution.canReceiveDistribution(
    programId,
    beneficiaryAddress
);
console.log("Can receive distribution:", canReceive);
```

## 🛡️ Security Features

### For Beneficiaries
- Verification required for enrollment
- One-time registration per address
- Secure identity hash storage (IPFS)
- Activity status tracking

### For Programs
- Admin-only controls
- Funding validation
- Beneficiary limits
- Distribution period enforcement

### For Platform
- Owner-controlled verifier activation
- Platform fee management (max 5%)
- Emergency suspension system
- ReentrancyGuard on all fund transfers

## 🏗️ Architecture

### Smart Contract Structure

```
UBIDistribution
├── Program Management
│   ├── createProgram()
│   ├── fundProgram()
│   ├── updateProgramStatus()
│   └── updateProgramSettings()
├── Beneficiary System
│   ├── registerBeneficiary()
│   ├── enrollInProgram()
│   ├── updateBeneficiaryWeight()
│   └── updateBeneficiaryTier()
├── Verification System
│   ├── registerVerifier()
│   ├── setVerifierStatus()
│   └── verifyBeneficiary()
├── Distribution Engine
│   └── executeDistribution()
└── Admin Functions
    ├── updatePlatformFee()
    ├── withdrawPlatformFees()
    ├── suspendBeneficiary()
    └── reactivateBeneficiary()
```

### Key Data Structures

**UBIProgram**
- Program metadata (name, description, admin)
- Distribution parameters (amount, period)
- Funding and statistics
- Status and beneficiary limits

**Beneficiary**
- Personal information (encrypted)
- Verification level and status
- Distribution statistics
- Weight and tier assignments

**Verifier**
- Organization details
- Maximum verification level
- Verification count and status

**Distribution**
- Recipients and amounts
- Timestamp and executor
- Total distribution amount

## 📝 Events

### Program Events
- `ProgramCreated(programId, name, admin, distributionAmount, timestamp)`
- `ProgramFunded(programId, funder, amount, timestamp)`
- `ProgramStatusUpdated(programId, newStatus)`

### Beneficiary Events
- `BeneficiaryRegistered(beneficiaryAddress, name, timestamp)`
- `BeneficiaryEnrolled(programId, beneficiary, timestamp)`
- `BeneficiaryVerified(beneficiaryAddress, verifier, level, timestamp)`

### Distribution Events
- `DistributionExecuted(distributionId, programId, recipientCount, totalAmount, timestamp)`
- `BeneficiaryPaid(programId, beneficiary, amount, timestamp)`

### Admin Events
- `VerifierRegistered(verifierAddress, organization, maxLevel)`
- `PlatformFeeUpdated(newFeePercent)`

## 🧪 Testing

### Test Coverage

```bash
npm test
```

**Test Results**: ✅ 45/45 passing

### Test Categories
1. **Deployment** (4 tests) - Initial state verification
2. **Program Management** (8 tests) - Create, fund, update programs
3. **Beneficiary Registration** (5 tests) - Registration and settings
4. **Verifier System** (4 tests) - Verification flow
5. **Program Enrollment** (4 tests) - Enrollment validations
6. **Distribution Execution** (6 tests) - Distribution mechanics
7. **Distribution Methods** (3 tests) - Equal, weighted, tiered
8. **Admin Functions** (5 tests) - Platform management
9. **View Functions** (3 tests) - Data retrieval
10. **Edge Cases** (3 tests) - Out of funds, suspensions

### Gas Usage

Typical gas costs (via-IR compilation):
- Deploy: ~3,760,463 gas
- Create Program: ~328,000 gas
- Register Beneficiary: ~217,000 gas
- Enroll in Program: ~160,000 gas
- Execute Distribution (3 beneficiaries): ~295,000 gas
- Verify Beneficiary: ~69,857 gas

## 🔄 Distribution Flow

1. **Setup Phase**
   - Admin creates UBI program with parameters
   - Program is funded with CELO
   - Verifiers are registered and activated

2. **Registration Phase**
   - Beneficiaries register with personal details
   - Verifiers verify beneficiary identities
   - Beneficiaries enroll in programs

3. **Distribution Phase**
   - Time period elapses (e.g., weekly)
   - Admin executes distribution
   - Contract calculates amounts based on method
   - Funds are transferred to beneficiaries
   - Platform fee is collected

4. **Maintenance Phase**
   - Monitor program funding levels
   - Add funds as needed
   - Manage beneficiary status
   - Track distribution statistics

## 💰 Economics

### Platform Fee
- Default: 1% of each distribution
- Maximum: 5% (hard cap)
- Adjustable by contract owner
- Used for platform maintenance and development

### Distribution Calculation Examples

**Equal Distribution**
- Program amount: 10 CELO per beneficiary
- Active beneficiaries: 10
- Total distribution: 100 CELO
- Platform fee (1%): 1 CELO
- Total cost: 101 CELO

**Weighted Distribution**
- Beneficiary A (weight 100): 33.33% of pool
- Beneficiary B (weight 200): 66.67% of pool
- Pool: 10 beneficiaries × 10 CELO = 100 CELO
- Distribution proportional to weights

**Tiered Distribution**
- Tier 1: Base amount × 1/5 = 2 CELO
- Tier 3: Base amount × 3/5 = 6 CELO
- Tier 5: Base amount × 5/5 = 10 CELO

## 📚 Additional Resources

- [Celo Documentation](https://docs.celo.org)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts)
- [Hardhat Documentation](https://hardhat.org/docs)
- [Ethers.js Documentation](https://docs.ethers.org)

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:
1. Fork the repository
2. Create a feature branch
3. Write tests for new functionality
4. Ensure all tests pass
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## ⚠️ Disclaimer

This software is provided "as is" without warranty. Use at your own risk. Always audit smart contracts before mainnet deployment.

## 🆘 Support

For issues and questions:
- Open an issue on GitHub
- Review existing documentation
- Check test files for usage examples

## 🎯 Roadmap

### Completed ✅
- Core UBI distribution system
- Multiple distribution methods
- Verification system
- Program management
- Comprehensive testing
- Celo deployment

### Future Enhancements 🚀
- Frontend web application
- Mobile app integration
- Oracle integration for need-based calculations
- Multi-token support (cUSD, cEUR)
- Governance system for beneficiaries
- Integration with identity providers
- Automated program funding from DAOs
- Analytics dashboard
- Recurring donation system
- Impact reporting tools
