// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title UBIDistribution
 * @dev Universal Basic Income distribution platform on Celo
 * @notice Enables creation and management of UBI programs with periodic distributions
 */
contract UBIDistribution is Ownable, ReentrancyGuard {
    
    // ============ State Variables ============
    
    uint256 public totalPrograms;
    uint256 public totalBeneficiaries;
    uint256 public totalDistributed;
    uint256 public totalDistributions;
    
    uint256 public platformFeePercent = 100; // 1% in basis points
    uint256 public constant BASIS_POINTS = 10000;
    uint256 public constant MIN_DISTRIBUTION_AMOUNT = 0.01 ether;
    uint256 public constant MIN_DISTRIBUTION_PERIOD = 1 days;
    
    // ============ Enums ============
    
    enum ProgramStatus { Active, Paused, Closed, OutOfFunds }
    enum BeneficiaryStatus { Pending, Active, Suspended, Removed }
    enum VerificationLevel { None, Basic, Advanced, Government }
    enum DistributionMethod { Equal, Weighted, Tiered, NeedBased }
    
    // ============ Structs ============
    
    struct UBIProgram {
        uint256 programId;
        string name;
        string description;
        address admin;
        uint256 distributionAmount;      // Amount per beneficiary per period
        uint256 distributionPeriod;      // Time between distributions (seconds)
        uint256 lastDistribution;        // Timestamp of last distribution
        uint256 nextDistribution;        // Timestamp of next distribution
        uint256 totalFunding;            // Total funds in program
        uint256 beneficiaryCount;        // Number of beneficiaries
        uint256 totalDistributed;        // Total amount distributed
        uint256 distributionCount;       // Number of distributions made
        DistributionMethod method;
        VerificationLevel requiredLevel;
        ProgramStatus status;
        uint256 maxBeneficiaries;        // Maximum number of beneficiaries (0 = unlimited)
        uint256 createdAt;
        bool exists;
    }
    
    struct Beneficiary {
        address beneficiaryAddress;
        string name;
        string identificationHash;       // IPFS hash of encrypted ID
        string contactInfo;
        VerificationLevel verificationLevel;
        BeneficiaryStatus status;
        uint256 totalReceived;           // Total UBI received
        uint256 distributionCount;       // Number of distributions received
        uint256 lastDistributionTime;    // Last time received distribution
        uint256 weight;                  // For weighted distributions (default 100)
        uint256 tier;                    // For tiered distributions
        uint256 registeredAt;
        bool exists;
    }
    
    struct ProgramBeneficiary {
        address beneficiaryAddress;
        uint256 joinedAt;
        uint256 lastClaim;
        uint256 totalClaimed;
        uint256 claimCount;
        bool isActive;
    }
    
    struct Distribution {
        uint256 distributionId;
        uint256 programId;
        address[] recipients;
        uint256[] amounts;
        uint256 totalAmount;
        uint256 timestamp;
        address executor;
    }
    
    struct Verifier {
        address verifierAddress;
        string organization;
        VerificationLevel maxLevel;
        uint256 verificationCount;
        bool isActive;
        uint256 registeredAt;
        bool exists;
    }
    
    // ============ Mappings ============
    
    mapping(uint256 => UBIProgram) public programs;
    mapping(address => Beneficiary) public beneficiaries;
    mapping(address => Verifier) public verifiers;
    mapping(uint256 => Distribution) public distributions;
    
    // Program-specific mappings
    mapping(uint256 => mapping(address => ProgramBeneficiary)) public programBeneficiaries;
    mapping(uint256 => address[]) public programBeneficiaryList;
    mapping(address => uint256[]) public beneficiaryPrograms;
    mapping(uint256 => uint256[]) public programDistributions;
    
    // Accumulated platform fees
    uint256 public platformFees;
    
    // ============ Events ============
    
    event ProgramCreated(
        uint256 indexed programId,
        string name,
        address indexed admin,
        uint256 distributionAmount,
        uint256 timestamp
    );
    
    event ProgramFunded(
        uint256 indexed programId,
        address indexed funder,
        uint256 amount,
        uint256 timestamp
    );
    
    event BeneficiaryRegistered(
        address indexed beneficiaryAddress,
        string name,
        uint256 timestamp
    );
    
    event BeneficiaryVerified(
        address indexed beneficiaryAddress,
        address indexed verifier,
        VerificationLevel level,
        uint256 timestamp
    );
    
    event BeneficiaryEnrolled(
        uint256 indexed programId,
        address indexed beneficiary,
        uint256 timestamp
    );
    
    event DistributionExecuted(
        uint256 indexed distributionId,
        uint256 indexed programId,
        uint256 recipientCount,
        uint256 totalAmount,
        uint256 timestamp
    );
    
    event BeneficiaryPaid(
        uint256 indexed programId,
        address indexed beneficiary,
        uint256 amount,
        uint256 timestamp
    );
    
    event ProgramStatusUpdated(
        uint256 indexed programId,
        ProgramStatus newStatus
    );
    
    event VerifierRegistered(
        address indexed verifierAddress,
        string organization,
        VerificationLevel maxLevel
    );
    
    event PlatformFeeUpdated(uint256 newFeePercent);
    
    // ============ Modifiers ============
    
    modifier onlyProgramAdmin(uint256 _programId) {
        require(programs[_programId].exists, "Program does not exist");
        require(
            programs[_programId].admin == msg.sender || owner() == msg.sender,
            "Not program admin"
        );
        _;
    }
    
    modifier onlyActiveBeneficiary() {
        require(beneficiaries[msg.sender].exists, "Not registered");
        require(
            beneficiaries[msg.sender].status == BeneficiaryStatus.Active,
            "Beneficiary not active"
        );
        _;
    }
    
    modifier onlyActiveVerifier() {
        require(verifiers[msg.sender].exists, "Not registered verifier");
        require(verifiers[msg.sender].isActive, "Verifier not active");
        _;
    }
    
    modifier programExists(uint256 _programId) {
        require(programs[_programId].exists, "Program does not exist");
        _;
    }
    
    // ============ Constructor ============
    
    constructor() Ownable(msg.sender) {
        // Initialize contract
    }
    
    // ============ Program Management Functions ============
    
    /**
     * @dev Create a new UBI program
     */
    function createProgram(
        string memory _name,
        string memory _description,
        uint256 _distributionAmount,
        uint256 _distributionPeriod,
        DistributionMethod _method,
        VerificationLevel _requiredLevel,
        uint256 _maxBeneficiaries
    ) external payable returns (uint256) {
        require(bytes(_name).length > 0, "Name required");
        require(_distributionAmount >= MIN_DISTRIBUTION_AMOUNT, "Amount too low");
        require(_distributionPeriod >= MIN_DISTRIBUTION_PERIOD, "Period too short");
        
        totalPrograms++;
        
        programs[totalPrograms] = UBIProgram({
            programId: totalPrograms,
            name: _name,
            description: _description,
            admin: msg.sender,
            distributionAmount: _distributionAmount,
            distributionPeriod: _distributionPeriod,
            lastDistribution: 0,
            nextDistribution: block.timestamp + _distributionPeriod,
            totalFunding: msg.value,
            beneficiaryCount: 0,
            totalDistributed: 0,
            distributionCount: 0,
            method: _method,
            requiredLevel: _requiredLevel,
            status: msg.value > 0 ? ProgramStatus.Active : ProgramStatus.OutOfFunds,
            maxBeneficiaries: _maxBeneficiaries,
            createdAt: block.timestamp,
            exists: true
        });
        
        emit ProgramCreated(
            totalPrograms,
            _name,
            msg.sender,
            _distributionAmount,
            block.timestamp
        );
        
        if (msg.value > 0) {
            emit ProgramFunded(totalPrograms, msg.sender, msg.value, block.timestamp);
        }
        
        return totalPrograms;
    }
    
    /**
     * @dev Fund a program
     */
    function fundProgram(uint256 _programId) 
        external 
        payable 
        programExists(_programId) 
    {
        require(msg.value > 0, "Amount must be greater than 0");
        
        UBIProgram storage program = programs[_programId];
        program.totalFunding += msg.value;
        
        // Reactivate if it was out of funds
        if (program.status == ProgramStatus.OutOfFunds) {
            program.status = ProgramStatus.Active;
        }
        
        emit ProgramFunded(_programId, msg.sender, msg.value, block.timestamp);
    }
    
    /**
     * @dev Update program status
     */
    function updateProgramStatus(uint256 _programId, ProgramStatus _newStatus)
        external
        onlyProgramAdmin(_programId)
    {
        programs[_programId].status = _newStatus;
        emit ProgramStatusUpdated(_programId, _newStatus);
    }
    
    /**
     * @dev Update program distribution settings
     */
    function updateProgramSettings(
        uint256 _programId,
        uint256 _distributionAmount,
        uint256 _distributionPeriod
    ) external onlyProgramAdmin(_programId) {
        require(_distributionAmount >= MIN_DISTRIBUTION_AMOUNT, "Amount too low");
        require(_distributionPeriod >= MIN_DISTRIBUTION_PERIOD, "Period too short");
        
        UBIProgram storage program = programs[_programId];
        program.distributionAmount = _distributionAmount;
        program.distributionPeriod = _distributionPeriod;
    }
    
    // ============ Beneficiary Functions ============
    
    /**
     * @dev Register as a beneficiary
     */
    function registerBeneficiary(
        string memory _name,
        string memory _identificationHash,
        string memory _contactInfo
    ) external {
        require(!beneficiaries[msg.sender].exists, "Already registered");
        require(bytes(_name).length > 0, "Name required");
        
        beneficiaries[msg.sender] = Beneficiary({
            beneficiaryAddress: msg.sender,
            name: _name,
            identificationHash: _identificationHash,
            contactInfo: _contactInfo,
            verificationLevel: VerificationLevel.None,
            status: BeneficiaryStatus.Pending,
            totalReceived: 0,
            distributionCount: 0,
            lastDistributionTime: 0,
            weight: 100, // Default weight
            tier: 1,     // Default tier
            registeredAt: block.timestamp,
            exists: true
        });
        
        totalBeneficiaries++;
        
        emit BeneficiaryRegistered(msg.sender, _name, block.timestamp);
    }
    
    /**
     * @dev Enroll beneficiary in a program
     */
    function enrollInProgram(uint256 _programId)
        external
        onlyActiveBeneficiary
        programExists(_programId)
    {
        UBIProgram storage program = programs[_programId];
        
        require(program.status == ProgramStatus.Active, "Program not active");
        require(
            !programBeneficiaries[_programId][msg.sender].isActive,
            "Already enrolled"
        );
        require(
            beneficiaries[msg.sender].verificationLevel >= program.requiredLevel,
            "Verification level insufficient"
        );
        
        // Check max beneficiaries
        if (program.maxBeneficiaries > 0) {
            require(
                program.beneficiaryCount < program.maxBeneficiaries,
                "Program at capacity"
            );
        }
        
        programBeneficiaries[_programId][msg.sender] = ProgramBeneficiary({
            beneficiaryAddress: msg.sender,
            joinedAt: block.timestamp,
            lastClaim: 0,
            totalClaimed: 0,
            claimCount: 0,
            isActive: true
        });
        
        programBeneficiaryList[_programId].push(msg.sender);
        beneficiaryPrograms[msg.sender].push(_programId);
        
        program.beneficiaryCount++;
        
        emit BeneficiaryEnrolled(_programId, msg.sender, block.timestamp);
    }
    
    /**
     * @dev Update beneficiary weight (for weighted distributions)
     */
    function updateBeneficiaryWeight(address _beneficiary, uint256 _weight)
        external
        onlyOwner
    {
        require(beneficiaries[_beneficiary].exists, "Beneficiary not found");
        require(_weight > 0 && _weight <= 1000, "Weight must be 1-1000");
        
        beneficiaries[_beneficiary].weight = _weight;
    }
    
    /**
     * @dev Update beneficiary tier (for tiered distributions)
     */
    function updateBeneficiaryTier(address _beneficiary, uint256 _tier)
        external
        onlyOwner
    {
        require(beneficiaries[_beneficiary].exists, "Beneficiary not found");
        require(_tier > 0 && _tier <= 10, "Tier must be 1-10");
        
        beneficiaries[_beneficiary].tier = _tier;
    }
    
    // ============ Verification Functions ============
    
    /**
     * @dev Register as a verifier
     */
    function registerVerifier(
        string memory _organization,
        VerificationLevel _maxLevel
    ) external {
        require(!verifiers[msg.sender].exists, "Already registered");
        require(bytes(_organization).length > 0, "Organization required");
        
        verifiers[msg.sender] = Verifier({
            verifierAddress: msg.sender,
            organization: _organization,
            maxLevel: _maxLevel,
            verificationCount: 0,
            isActive: false, // Requires owner activation
            registeredAt: block.timestamp,
            exists: true
        });
        
        emit VerifierRegistered(msg.sender, _organization, _maxLevel);
    }
    
    /**
     * @dev Activate/deactivate verifier (owner only)
     */
    function setVerifierStatus(address _verifier, bool _isActive)
        external
        onlyOwner
    {
        require(verifiers[_verifier].exists, "Verifier not found");
        verifiers[_verifier].isActive = _isActive;
    }
    
    /**
     * @dev Verify a beneficiary
     */
    function verifyBeneficiary(
        address _beneficiary,
        VerificationLevel _level
    ) external onlyActiveVerifier {
        require(beneficiaries[_beneficiary].exists, "Beneficiary not found");
        require(_level <= verifiers[msg.sender].maxLevel, "Level exceeds verifier max");
        require(
            _level > beneficiaries[_beneficiary].verificationLevel,
            "Level not higher than current"
        );
        
        beneficiaries[_beneficiary].verificationLevel = _level;
        
        // Activate beneficiary if pending
        if (beneficiaries[_beneficiary].status == BeneficiaryStatus.Pending) {
            beneficiaries[_beneficiary].status = BeneficiaryStatus.Active;
        }
        
        verifiers[msg.sender].verificationCount++;
        
        emit BeneficiaryVerified(_beneficiary, msg.sender, _level, block.timestamp);
    }
    
    // ============ Distribution Functions ============
    
    /**
     * @dev Execute distribution for a program
     */
    function executeDistribution(uint256 _programId)
        external
        onlyProgramAdmin(_programId)
        nonReentrant
    {
        UBIProgram storage program = programs[_programId];
        
        require(program.status == ProgramStatus.Active, "Program not active");
        require(
            block.timestamp >= program.nextDistribution,
            "Distribution period not reached"
        );
        require(program.beneficiaryCount > 0, "No beneficiaries enrolled");
        
        address[] memory recipients = programBeneficiaryList[_programId];
        uint256[] memory amounts = new uint256[](recipients.length);
        uint256 totalAmount = 0;
        uint256 activeCount = 0;
        
        // Calculate distribution amounts based on method
        if (program.method == DistributionMethod.Equal) {
            // Equal distribution
            for (uint256 i = 0; i < recipients.length; i++) {
                if (programBeneficiaries[_programId][recipients[i]].isActive &&
                    beneficiaries[recipients[i]].status == BeneficiaryStatus.Active) {
                    amounts[i] = program.distributionAmount;
                    totalAmount += amounts[i];
                    activeCount++;
                }
            }
        } else if (program.method == DistributionMethod.Weighted) {
            // Weighted distribution
            uint256 totalWeight = 0;
            for (uint256 i = 0; i < recipients.length; i++) {
                if (programBeneficiaries[_programId][recipients[i]].isActive &&
                    beneficiaries[recipients[i]].status == BeneficiaryStatus.Active) {
                    totalWeight += beneficiaries[recipients[i]].weight;
                    activeCount++;
                }
            }
            
            uint256 poolAmount = program.distributionAmount * activeCount;
            for (uint256 i = 0; i < recipients.length; i++) {
                if (programBeneficiaries[_programId][recipients[i]].isActive &&
                    beneficiaries[recipients[i]].status == BeneficiaryStatus.Active) {
                    amounts[i] = (poolAmount * beneficiaries[recipients[i]].weight) / totalWeight;
                    totalAmount += amounts[i];
                }
            }
        } else if (program.method == DistributionMethod.Tiered) {
            // Tiered distribution (higher tier = higher amount)
            for (uint256 i = 0; i < recipients.length; i++) {
                if (programBeneficiaries[_programId][recipients[i]].isActive &&
                    beneficiaries[recipients[i]].status == BeneficiaryStatus.Active) {
                    amounts[i] = program.distributionAmount * beneficiaries[recipients[i]].tier / 5;
                    totalAmount += amounts[i];
                    activeCount++;
                }
            }
        } else {
            // Need-based (default to equal for now)
            for (uint256 i = 0; i < recipients.length; i++) {
                if (programBeneficiaries[_programId][recipients[i]].isActive &&
                    beneficiaries[recipients[i]].status == BeneficiaryStatus.Active) {
                    amounts[i] = program.distributionAmount;
                    totalAmount += amounts[i];
                    activeCount++;
                }
            }
        }
        
        require(activeCount > 0, "No active beneficiaries");
        
        // Calculate platform fee
        uint256 fee = (totalAmount * platformFeePercent) / BASIS_POINTS;
        uint256 totalWithFee = totalAmount + fee;
        
        require(program.totalFunding >= totalWithFee, "Insufficient program funds");
        
        // Update program
        program.totalFunding -= totalWithFee;
        program.totalDistributed += totalAmount;
        program.lastDistribution = block.timestamp;
        program.nextDistribution = block.timestamp + program.distributionPeriod;
        program.distributionCount++;
        
        // Check if out of funds
        if (program.totalFunding < totalWithFee) {
            program.status = ProgramStatus.OutOfFunds;
        }
        
        // Accumulate platform fees
        platformFees += fee;
        
        // Process payments to beneficiaries
        for (uint256 i = 0; i < recipients.length; i++) {
            if (amounts[i] > 0) {
                address beneficiary = recipients[i];
                
                // Update beneficiary stats
                beneficiaries[beneficiary].totalReceived += amounts[i];
                beneficiaries[beneficiary].distributionCount++;
                beneficiaries[beneficiary].lastDistributionTime = block.timestamp;
                
                // Update program beneficiary stats
                programBeneficiaries[_programId][beneficiary].lastClaim = block.timestamp;
                programBeneficiaries[_programId][beneficiary].totalClaimed += amounts[i];
                programBeneficiaries[_programId][beneficiary].claimCount++;
                
                // Transfer funds
                (bool success, ) = payable(beneficiary).call{value: amounts[i]}("");
                require(success, "Transfer failed");
                
                emit BeneficiaryPaid(_programId, beneficiary, amounts[i], block.timestamp);
            }
        }
        
        // Create distribution record
        totalDistributions++;
        distributions[totalDistributions] = Distribution({
            distributionId: totalDistributions,
            programId: _programId,
            recipients: recipients,
            amounts: amounts,
            totalAmount: totalAmount,
            timestamp: block.timestamp,
            executor: msg.sender
        });
        
        programDistributions[_programId].push(totalDistributions);
        
        // Update global stats
        totalDistributed += totalAmount;
        
        emit DistributionExecuted(
            totalDistributions,
            _programId,
            activeCount,
            totalAmount,
            block.timestamp
        );
    }
    
    /**
     * @dev Emergency withdraw for program admin
     */
    function withdrawProgramFunds(uint256 _programId, uint256 _amount)
        external
        onlyProgramAdmin(_programId)
        nonReentrant
    {
        UBIProgram storage program = programs[_programId];
        require(_amount > 0 && _amount <= program.totalFunding, "Invalid amount");
        
        program.totalFunding -= _amount;
        
        if (program.totalFunding == 0) {
            program.status = ProgramStatus.OutOfFunds;
        }
        
        (bool success, ) = payable(msg.sender).call{value: _amount}("");
        require(success, "Transfer failed");
    }
    
    // ============ View Functions ============
    
    /**
     * @dev Get program details
     */
    function getProgram(uint256 _programId)
        external
        view
        programExists(_programId)
        returns (UBIProgram memory)
    {
        return programs[_programId];
    }
    
    /**
     * @dev Get program beneficiaries
     */
    function getProgramBeneficiaries(uint256 _programId)
        external
        view
        programExists(_programId)
        returns (address[] memory)
    {
        return programBeneficiaryList[_programId];
    }
    
    /**
     * @dev Get program distributions
     */
    function getProgramDistributions(uint256 _programId)
        external
        view
        programExists(_programId)
        returns (uint256[] memory)
    {
        return programDistributions[_programId];
    }
    
    /**
     * @dev Get beneficiary details
     */
    function getBeneficiary(address _beneficiaryAddress)
        external
        view
        returns (Beneficiary memory)
    {
        require(beneficiaries[_beneficiaryAddress].exists, "Beneficiary not found");
        return beneficiaries[_beneficiaryAddress];
    }
    
    /**
     * @dev Get beneficiary programs
     */
    function getBeneficiaryPrograms(address _beneficiaryAddress)
        external
        view
        returns (uint256[] memory)
    {
        return beneficiaryPrograms[_beneficiaryAddress];
    }
    
    /**
     * @dev Get verifier details
     */
    function getVerifier(address _verifierAddress)
        external
        view
        returns (Verifier memory)
    {
        require(verifiers[_verifierAddress].exists, "Verifier not found");
        return verifiers[_verifierAddress];
    }
    
    /**
     * @dev Get distribution details
     */
    function getDistribution(uint256 _distributionId)
        external
        view
        returns (Distribution memory)
    {
        require(_distributionId > 0 && _distributionId <= totalDistributions, "Invalid ID");
        return distributions[_distributionId];
    }
    
    /**
     * @dev Get contract statistics
     */
    function getStats()
        external
        view
        returns (
            uint256 _totalPrograms,
            uint256 _totalBeneficiaries,
            uint256 _totalDistributed,
            uint256 _totalDistributions,
            uint256 _platformFees,
            uint256 _platformFeePercent
        )
    {
        return (
            totalPrograms,
            totalBeneficiaries,
            totalDistributed,
            totalDistributions,
            platformFees,
            platformFeePercent
        );
    }
    
    /**
     * @dev Check if beneficiary can receive distribution
     */
    function canReceiveDistribution(uint256 _programId, address _beneficiary)
        external
        view
        returns (bool)
    {
        if (!programs[_programId].exists) return false;
        if (!programBeneficiaries[_programId][_beneficiary].isActive) return false;
        if (beneficiaries[_beneficiary].status != BeneficiaryStatus.Active) return false;
        if (programs[_programId].status != ProgramStatus.Active) return false;
        if (block.timestamp < programs[_programId].nextDistribution) return false;
        
        return true;
    }
    
    // ============ Admin Functions ============
    
    /**
     * @dev Update platform fee
     */
    function updatePlatformFee(uint256 _newFeePercent) external onlyOwner {
        require(_newFeePercent <= 500, "Fee cannot exceed 5%");
        platformFeePercent = _newFeePercent;
        
        emit PlatformFeeUpdated(_newFeePercent);
    }
    
    /**
     * @dev Withdraw platform fees
     */
    function withdrawPlatformFees() external onlyOwner nonReentrant {
        uint256 amount = platformFees;
        require(amount > 0, "No fees to withdraw");
        
        platformFees = 0;
        
        (bool success, ) = payable(owner()).call{value: amount}("");
        require(success, "Transfer failed");
    }
    
    /**
     * @dev Suspend beneficiary
     */
    function suspendBeneficiary(address _beneficiary, string memory _reason)
        external
        onlyOwner
    {
        require(beneficiaries[_beneficiary].exists, "Beneficiary not found");
        beneficiaries[_beneficiary].status = BeneficiaryStatus.Suspended;
    }
    
    /**
     * @dev Reactivate beneficiary
     */
    function reactivateBeneficiary(address _beneficiary)
        external
        onlyOwner
    {
        require(beneficiaries[_beneficiary].exists, "Beneficiary not found");
        require(
            beneficiaries[_beneficiary].status == BeneficiaryStatus.Suspended,
            "Not suspended"
        );
        beneficiaries[_beneficiary].status = BeneficiaryStatus.Active;
    }
    
    // Allow contract to receive ETH
    receive() external payable {}
}
