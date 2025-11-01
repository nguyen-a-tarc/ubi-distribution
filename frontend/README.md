# UBI Distribution Platform - Frontend

React-based frontend for the UBI Distribution smart contract on Celo Sepolia testnet.

## 🚀 Features

- **MetaMask Integration**: Connect wallet and interact with Celo blockchain
- **Program Management**: Create and manage Universal Basic Income programs
- **Beneficiary System**: Register, verify, and enroll beneficiaries
- **Verifier System**: Identity verification with multiple levels
- **Distribution Execution**: Automated periodic UBI distributions
- **Real-time Stats**: Track programs, beneficiaries, and distributions

## 📋 Prerequisites

- Node.js (v16+)
- MetaMask browser extension
- Celo Sepolia testnet CELO (get from [faucet](https://faucet.celo.org/alfajores))

## 🛠️ Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## 🌐 Usage

### For All Users

1. **Connect Wallet**
   - Click "Connect Wallet" button
   - Approve MetaMask connection
   - Switch to Celo Sepolia network if prompted

2. **View Dashboard**
   - See platform statistics
   - Browse active UBI programs
   - View your beneficiary profile (if registered)

### For Program Admins

1. **Create Program**
   - Navigate to "Create Program" tab
   - Fill in program details:
     - Name and description
     - Distribution amount and period
     - Distribution method (Equal, Weighted, Tiered, Need-Based)
     - Required verification level
     - Maximum beneficiaries (0 for unlimited)
     - Initial funding
   - Submit transaction

2. **Manage Programs**
   - Fund existing programs
   - Execute distributions when due
   - Monitor beneficiary enrollments

### For Beneficiaries

1. **Register**
   - Go to "Beneficiary" tab
   - Provide:
     - Full name
     - Identification hash (IPFS hash of encrypted ID)
     - Contact information
   - Submit registration

2. **Get Verified**
   - Wait for verifier to verify your identity
   - Verification levels: None → Basic → Advanced → Government

3. **Enroll in Programs**
   - Browse active programs
   - Check eligibility (verification level required)
   - Click "Enroll" on eligible programs

4. **Receive Distributions**
   - Automatically receive CELO when distributions execute
   - Track total received and distribution count

### For Verifiers

1. **Register**
   - Navigate to "Verifier" tab
   - Provide organization name
   - Select maximum verification level you can provide
   - Wait for owner activation

2. **Verify Beneficiaries**
   - Access beneficiary verification interface
   - Review identity documents (off-chain)
   - Assign appropriate verification level
   - Submit verification transaction

## 🔧 Configuration

- **Contract Address**: `0xd3C543785354A0f805932911163974a2263E1293`
- **Network**: Celo Sepolia Testnet (Chain ID: 11142220)
- **RPC URL**: `https://forno.celo-sepolia.celo-testnet.org`
- **Explorer**: https://sepolia.celoscan.io
- **Port**: 3009

All configuration is in `src/config.js`.

## 📊 Distribution Methods

1. **Equal**: Same amount to all beneficiaries
2. **Weighted**: Based on beneficiary weight (admin-assigned)
3. **Tiered**: Based on beneficiary tier level
4. **Need-Based**: Custom calculation based on needs assessment

## 🔐 Verification Levels

- **None (0)**: No verification required
- **Basic (1)**: Basic identity verification
- **Advanced (2)**: Enhanced verification with additional checks
- **Government (3)**: Government-issued ID verification

## 💰 Platform Fees

A small platform fee (default 2%) is charged on each distribution to sustain the platform.

## 🧪 Testing

1. Get Celo Sepolia testnet tokens from [Celo Faucet](https://faucet.celo.org/alfajores)
2. Connect wallet and switch to Celo Sepolia
3. Try creating a test program with small amounts
4. Register as beneficiary with test data
5. Test enrollment and distributions

## 🐛 Troubleshooting

### Wallet Won't Connect
- Ensure MetaMask is installed
- Check you're on Celo Sepolia network
- Try refreshing the page

### Transaction Fails
- Check you have enough CELO for gas
- Verify contract state allows the action
- Check beneficiary verification status
- Ensure program has sufficient funds

### Can't Enroll in Program
- Verify your beneficiary status is Active
- Check your verification level meets requirement
- Ensure program isn't at max capacity
- Confirm program status is Active

## 📱 Tech Stack

- **React** 18.2.0 - UI framework
- **Vite** 5.4.0 - Build tool & dev server
- **Ethers.js** 6.13.0 - Ethereum/Celo interaction
- **MetaMask** - Web3 wallet provider

## 🔗 Links

- [Smart Contract](../contracts/UBIDistribution.sol)
- [Deployment Info](../deployments/celo-sepolia.json)
- [Celo Documentation](https://docs.celo.org)
- [Contract on Explorer](https://sepolia.celoscan.io/address/0xd3C543785354A0f805932911163974a2263E1293)

## 📄 License

MIT License - See main project LICENSE file

---

Built with ❤️ for financial inclusion on Celo 🌍
