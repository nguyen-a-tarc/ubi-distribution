// UBI Distribution Contract Configuration
export const CONTRACT_ADDRESS = "0xd3C543785354A0f805932911163974a2263E1293";

// Celo Sepolia Testnet configuration
export const CELO_SEPOLIA_CONFIG = {
  chainId: "0xAA044C", // 11142220 in hex
  chainName: "Celo Sepolia Testnet",
  nativeCurrency: {
    name: "CELO",
    symbol: "CELO",
    decimals: 18
  },
  rpcUrls: ["https://forno.celo-sepolia.celo-testnet.org"],
  blockExplorerUrls: ["https://celo-alfajores.blockscout.com"]
};

// Contract ABI - UBI Distribution
export const CONTRACT_ABI = [
  // Program Management
  "function createProgram(string name, string description, uint256 distributionAmount, uint256 distributionPeriod, uint8 method, uint8 requiredLevel, uint256 maxBeneficiaries) external payable returns (uint256)",
  "function fundProgram(uint256 programId) external payable",
  "function updateProgramStatus(uint256 programId, uint8 newStatus) external",
  "function updateProgramSettings(uint256 programId, uint256 distributionAmount, uint256 distributionPeriod) external",
  "function withdrawProgramFunds(uint256 programId, uint256 amount) external",
  "function getProgram(uint256 programId) external view returns (tuple(uint256 programId, string name, string description, address admin, uint256 distributionAmount, uint256 distributionPeriod, uint256 lastDistribution, uint256 nextDistribution, uint256 totalFunding, uint256 beneficiaryCount, uint256 totalDistributed, uint256 distributionCount, uint8 method, uint8 requiredLevel, uint8 status, uint256 maxBeneficiaries, uint256 createdAt, bool exists))",
  "function getProgramBeneficiaries(uint256 programId) external view returns (address[])",
  "function getProgramDistributions(uint256 programId) external view returns (uint256[])",
  
  // Beneficiary Functions
  "function registerBeneficiary(string name, string identificationHash, string contactInfo) external",
  "function enrollInProgram(uint256 programId) external",
  "function updateBeneficiaryWeight(address beneficiary, uint256 weight) external",
  "function updateBeneficiaryTier(address beneficiary, uint256 tier) external",
  "function getBeneficiary(address beneficiaryAddress) external view returns (tuple(address beneficiaryAddress, string name, string identificationHash, string contactInfo, uint8 verificationLevel, uint8 status, uint256 totalReceived, uint256 distributionCount, uint256 lastDistributionTime, uint256 weight, uint256 tier, uint256 registeredAt, bool exists))",
  "function getBeneficiaryPrograms(address beneficiaryAddress) external view returns (uint256[])",
  
  // Verification Functions
  "function registerVerifier(string organization, uint8 maxLevel) external",
  "function setVerifierStatus(address verifier, bool isActive) external",
  "function verifyBeneficiary(address beneficiary, uint8 level) external",
  "function getVerifier(address verifierAddress) external view returns (tuple(address verifierAddress, string organization, uint8 maxLevel, uint256 verificationCount, bool isActive, uint256 registeredAt, bool exists))",
  
  // Distribution Functions
  "function executeDistribution(uint256 programId) external",
  "function getDistribution(uint256 distributionId) external view returns (tuple(uint256 distributionId, uint256 programId, address[] recipients, uint256[] amounts, uint256 totalAmount, uint256 timestamp, address executor))",
  "function canReceiveDistribution(uint256 programId, address beneficiary) external view returns (bool)",
  
  // Statistics and Info
  "function getStats() external view returns (uint256 totalPrograms, uint256 totalBeneficiaries, uint256 totalDistributed, uint256 totalDistributions, uint256 platformFees, uint256 platformFeePercent)",
  
  // Admin Functions
  "function updatePlatformFee(uint256 newFeePercent) external",
  "function withdrawPlatformFees() external",
  "function suspendBeneficiary(address beneficiary, string reason) external",
  "function reactivateBeneficiary(address beneficiary) external",
  "function owner() external view returns (address)",
  
  // Public state variables
  "function totalPrograms() external view returns (uint256)",
  "function totalBeneficiaries() external view returns (uint256)",
  "function totalDistributed() external view returns (uint256)",
  "function totalDistributions() external view returns (uint256)",
  "function platformFeePercent() external view returns (uint256)",
  "function platformFees() external view returns (uint256)",
  
  // Events
  "event ProgramCreated(uint256 indexed programId, string name, address indexed admin, uint256 distributionAmount, uint256 timestamp)",
  "event ProgramFunded(uint256 indexed programId, address indexed funder, uint256 amount, uint256 timestamp)",
  "event BeneficiaryRegistered(address indexed beneficiaryAddress, string name, uint256 timestamp)",
  "event BeneficiaryVerified(address indexed beneficiaryAddress, address indexed verifier, uint8 level, uint256 timestamp)",
  "event BeneficiaryEnrolled(uint256 indexed programId, address indexed beneficiary, uint256 timestamp)",
  "event DistributionExecuted(uint256 indexed distributionId, uint256 indexed programId, uint256 recipientCount, uint256 totalAmount, uint256 timestamp)",
  "event BeneficiaryPaid(uint256 indexed programId, address indexed beneficiary, uint256 amount, uint256 timestamp)",
  "event ProgramStatusUpdated(uint256 indexed programId, uint8 newStatus)",
  "event VerifierRegistered(address indexed verifierAddress, string organization, uint8 maxLevel)",
  "event PlatformFeeUpdated(uint256 newFeePercent)"
];

// Enums
export const PROGRAM_STATUS = {
  0: "Active",
  1: "Paused",
  2: "Closed",
  3: "Out of Funds",
  Active: 0,
  Paused: 1,
  Closed: 2,
  OutOfFunds: 3
};

export const BENEFICIARY_STATUS = {
  0: "Pending",
  1: "Active",
  2: "Suspended",
  3: "Removed",
  Pending: 0,
  Active: 1,
  Suspended: 2,
  Removed: 3
};

export const VERIFICATION_LEVEL = {
  0: "None",
  1: "Basic",
  2: "Advanced",
  3: "Government",
  None: 0,
  Basic: 1,
  Advanced: 2,
  Government: 3
};

export const DISTRIBUTION_METHOD = {
  0: "Equal",
  1: "Weighted",
  2: "Tiered",
  3: "Need-Based",
  Equal: 0,
  Weighted: 1,
  Tiered: 2,
  NeedBased: 3
};

// Constants
export const MIN_DISTRIBUTION_AMOUNT = "0.01"; // 0.01 CELO
export const MIN_DISTRIBUTION_PERIOD = 86400; // 1 day in seconds
export const PLATFORM_FEE_PERCENT = 1; // 1%

// Helper Functions
export const formatDate = (timestamp) => {
  if (!timestamp || timestamp === 0) return "N/A";
  const date = new Date(Number(timestamp) * 1000);
  return date.toLocaleString();
};

export const formatDateShort = (timestamp) => {
  if (!timestamp || timestamp === 0) return "N/A";
  const date = new Date(Number(timestamp) * 1000);
  return date.toLocaleDateString();
};

export const formatTimeRemaining = (futureTimestamp) => {
  if (!futureTimestamp || futureTimestamp === 0) return "N/A";
  const now = Date.now();
  const future = Number(futureTimestamp) * 1000;
  const diff = future - now;
  
  if (diff <= 0) return "Ready now";
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

export const formatAddress = (address) => {
  if (!address) return "";
  return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
};

export const formatCelo = (amount) => {
  if (!amount) return "0";
  return parseFloat(amount).toFixed(4);
};

export const getProgramStatusName = (status) => {
  return PROGRAM_STATUS[status] || "Unknown";
};

export const getBeneficiaryStatusName = (status) => {
  return BENEFICIARY_STATUS[status] || "Unknown";
};

export const getVerificationLevelName = (level) => {
  return VERIFICATION_LEVEL[level] || "Unknown";
};

export const getDistributionMethodName = (method) => {
  return DISTRIBUTION_METHOD[method] || "Unknown";
};

export const getExplorerUrl = (address) => {
  return `${CELO_SEPOLIA_CONFIG.blockExplorerUrls[0]}/address/${address}`;
};

export const getTxUrl = (txHash) => {
  return `${CELO_SEPOLIA_CONFIG.blockExplorerUrls[0]}/tx/${txHash}`;
};

export const getStatusColor = (status, type) => {
  if (type === 'program') {
    switch(status) {
      case 0: return '#10b981'; // Active - green
      case 1: return '#f59e0b'; // Paused - amber
      case 2: return '#ef4444'; // Closed - red
      case 3: return '#dc2626'; // Out of Funds - dark red
      default: return '#6b7280';
    }
  } else if (type === 'beneficiary') {
    switch(status) {
      case 0: return '#f59e0b'; // Pending - amber
      case 1: return '#10b981'; // Active - green
      case 2: return '#ef4444'; // Suspended - red
      case 3: return '#991b1b'; // Removed - dark red
      default: return '#6b7280';
    }
  } else if (type === 'verification') {
    switch(status) {
      case 0: return '#6b7280'; // None - gray
      case 1: return '#3b82f6'; // Basic - blue
      case 2: return '#8b5cf6'; // Advanced - purple
      case 3: return '#10b981'; // Government - green
      default: return '#6b7280';
    }
  }
  return '#6b7280';
};

export const getPeriodOptions = () => [
  { value: 86400, label: "Daily (1 day)" },
  { value: 604800, label: "Weekly (7 days)" },
  { value: 1209600, label: "Bi-weekly (14 days)" },
  { value: 2592000, label: "Monthly (30 days)" },
  { value: 7776000, label: "Quarterly (90 days)" }
];

export const calculateDistributionCost = (amount, beneficiaryCount, feePercent = PLATFORM_FEE_PERCENT) => {
  const total = parseFloat(amount) * beneficiaryCount;
  const fee = total * (feePercent / 100);
  return {
    distributionTotal: total,
    platformFee: fee,
    totalCost: total + fee
  };
};

export const estimateRemainingDistributions = (totalFunding, distributionAmount, beneficiaryCount, feePercent = PLATFORM_FEE_PERCENT) => {
  const cost = calculateDistributionCost(distributionAmount, beneficiaryCount, feePercent);
  return Math.floor(parseFloat(totalFunding) / cost.totalCost);
};
