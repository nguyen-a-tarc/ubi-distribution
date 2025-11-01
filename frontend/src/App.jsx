import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import './App.css';
import {
  CONTRACT_ADDRESS,
  CONTRACT_ABI,
  CELO_SEPOLIA_CONFIG,
  formatDate,
  formatDateShort,
  formatTimeRemaining,
  formatAddress,
  formatCelo,
  getProgramStatusName,
  getBeneficiaryStatusName,
  getVerificationLevelName,
  getDistributionMethodName,
  getExplorerUrl,
  getTxUrl,
  getStatusColor,
  getPeriodOptions,
  calculateDistributionCost,
  estimateRemainingDistributions,
  PROGRAM_STATUS,
  BENEFICIARY_STATUS,
  VERIFICATION_LEVEL,
  DISTRIBUTION_METHOD,
  MIN_DISTRIBUTION_AMOUNT,
  MIN_DISTRIBUTION_PERIOD
} from './config';

function App() {
  // State Management
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [balance, setBalance] = useState('0');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Contract State
  const [stats, setStats] = useState({
    totalPrograms: 0,
    totalBeneficiaries: 0,
    totalDistributed: '0',
    totalDistributions: 0,
    platformFees: '0',
    platformFeePercent: 0
  });
  const [programs, setPrograms] = useState([]);
  const [beneficiaryData, setBeneficiaryData] = useState(null);
  const [verifierData, setVerifierData] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  
  // Form States
  const [programForm, setProgramForm] = useState({
    name: '',
    description: '',
    distributionAmount: '',
    distributionPeriod: '604800',
    method: '0',
    requiredLevel: '1',
    maxBeneficiaries: '0',
    initialFunding: ''
  });
  
  const [beneficiaryForm, setBeneficiaryForm] = useState({
    name: '',
    identificationHash: '',
    contactInfo: ''
  });
  
  const [verifierForm, setVerifierForm] = useState({
    organization: '',
    maxLevel: '1'
  });

  // Connect Wallet
  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        alert('Please install MetaMask to use this DApp!');
        return;
      }

      setLoading(true);
      setError('');

      // Request account access
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      });

      // Check and switch to Celo Sepolia if needed
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: CELO_SEPOLIA_CONFIG.chainId }]
        });
      } catch (switchError) {
        // Chain doesn't exist, add it
        if (switchError.code === 4902) {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [CELO_SEPOLIA_CONFIG]
          });
        } else {
          throw switchError;
        }
      }

      // Setup ethers
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      setProvider(provider);
      setSigner(signer);
      setContract(contract);
      setAccount(accounts[0]);

      // Get balance
      const balance = await provider.getBalance(accounts[0]);
      setBalance(ethers.formatEther(balance));

      // Check if owner
      const owner = await contract.owner();
      setIsOwner(owner.toLowerCase() === accounts[0].toLowerCase());

      setSuccess('Wallet connected successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Error connecting wallet:', err);
      setError('Failed to connect wallet: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Load contract data
  const loadContractData = async () => {
    if (!contract) return;

    try {
      setLoading(true);

      // Load stats
      const stats = await contract.getStats();
      setStats({
        totalPrograms: Number(stats.totalPrograms),
        totalBeneficiaries: Number(stats.totalBeneficiaries),
        totalDistributed: ethers.formatEther(stats.totalDistributed),
        totalDistributions: Number(stats.totalDistributions),
        platformFees: ethers.formatEther(stats.platformFees),
        platformFeePercent: Number(stats.platformFeePercent) / 100
      });

      // Load programs
      const programCount = Number(stats.totalPrograms);
      const programsData = [];
      for (let i = 1; i <= programCount; i++) {
        try {
          const program = await contract.getProgram(i);
          if (program.exists) {
            programsData.push({
              programId: Number(program.programId),
              name: program.name,
              description: program.description,
              admin: program.admin,
              distributionAmount: ethers.formatEther(program.distributionAmount),
              distributionPeriod: Number(program.distributionPeriod),
              lastDistribution: Number(program.lastDistribution),
              nextDistribution: Number(program.nextDistribution),
              totalFunding: ethers.formatEther(program.totalFunding),
              beneficiaryCount: Number(program.beneficiaryCount),
              totalDistributed: ethers.formatEther(program.totalDistributed),
              distributionCount: Number(program.distributionCount),
              method: Number(program.method),
              requiredLevel: Number(program.requiredLevel),
              status: Number(program.status),
              maxBeneficiaries: Number(program.maxBeneficiaries),
              createdAt: Number(program.createdAt)
            });
          }
        } catch (err) {
          console.error(`Error loading program ${i}:`, err);
        }
      }
      setPrograms(programsData);

      // Load beneficiary data if registered
      if (account) {
        try {
          const beneficiary = await contract.getBeneficiary(account);
          if (beneficiary.exists) {
            setBeneficiaryData({
              address: beneficiary.beneficiaryAddress,
              name: beneficiary.name,
              identificationHash: beneficiary.identificationHash,
              contactInfo: beneficiary.contactInfo,
              verificationLevel: Number(beneficiary.verificationLevel),
              status: Number(beneficiary.status),
              totalReceived: ethers.formatEther(beneficiary.totalReceived),
              distributionCount: Number(beneficiary.distributionCount),
              lastDistributionTime: Number(beneficiary.lastDistributionTime),
              weight: Number(beneficiary.weight),
              tier: Number(beneficiary.tier),
              registeredAt: Number(beneficiary.registeredAt)
            });
          }
        } catch (err) {
          // Not registered as beneficiary
          setBeneficiaryData(null);
        }

        // Load verifier data if registered
        try {
          const verifier = await contract.getVerifier(account);
          if (verifier.exists) {
            setVerifierData({
              address: verifier.verifierAddress,
              organization: verifier.organization,
              maxLevel: Number(verifier.maxLevel),
              verificationCount: Number(verifier.verificationCount),
              isActive: verifier.isActive,
              registeredAt: Number(verifier.registeredAt)
            });
          }
        } catch (err) {
          // Not registered as verifier
          setVerifierData(null);
        }
      }
    } catch (err) {
      console.error('Error loading contract data:', err);
      setError('Failed to load data: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Create Program
  const createProgram = async (e) => {
    e.preventDefault();
    if (!contract) return;

    try {
      setLoading(true);
      setError('');

      const tx = await contract.createProgram(
        programForm.name,
        programForm.description,
        ethers.parseEther(programForm.distributionAmount),
        programForm.distributionPeriod,
        programForm.method,
        programForm.requiredLevel,
        programForm.maxBeneficiaries,
        { value: ethers.parseEther(programForm.initialFunding) }
      );

      setSuccess('Creating program... Please wait for confirmation.');
      await tx.wait();

      setSuccess('Program created successfully!');
      setProgramForm({
        name: '',
        description: '',
        distributionAmount: '',
        distributionPeriod: '604800',
        method: '0',
        requiredLevel: '1',
        maxBeneficiaries: '0',
        initialFunding: ''
      });

      await loadContractData();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      console.error('Error creating program:', err);
      setError('Failed to create program: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Register as Beneficiary
  const registerBeneficiary = async (e) => {
    e.preventDefault();
    if (!contract) return;

    try {
      setLoading(true);
      setError('');

      const tx = await contract.registerBeneficiary(
        beneficiaryForm.name,
        beneficiaryForm.identificationHash,
        beneficiaryForm.contactInfo
      );

      setSuccess('Registering... Please wait for confirmation.');
      await tx.wait();

      setSuccess('Registered successfully! Please wait for verification.');
      setBeneficiaryForm({
        name: '',
        identificationHash: '',
        contactInfo: ''
      });

      await loadContractData();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      console.error('Error registering:', err);
      setError('Failed to register: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Enroll in Program
  const enrollInProgram = async (programId) => {
    if (!contract) return;

    try {
      setLoading(true);
      setError('');

      const tx = await contract.enrollInProgram(programId);
      setSuccess('Enrolling in program... Please wait for confirmation.');
      await tx.wait();

      setSuccess('Enrolled successfully!');
      await loadContractData();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      console.error('Error enrolling:', err);
      setError('Failed to enroll: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fund Program
  const fundProgram = async (programId) => {
    if (!contract) return;

    const amount = prompt('Enter amount to fund (CELO):');
    if (!amount) return;

    try {
      setLoading(true);
      setError('');

      const tx = await contract.fundProgram(programId, {
        value: ethers.parseEther(amount)
      });

      setSuccess('Funding program... Please wait for confirmation.');
      await tx.wait();

      setSuccess('Program funded successfully!');
      await loadContractData();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      console.error('Error funding program:', err);
      setError('Failed to fund program: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Execute Distribution
  const executeDistribution = async (programId) => {
    if (!contract) return;

    if (!confirm('Execute distribution for this program?')) return;

    try {
      setLoading(true);
      setError('');

      const tx = await contract.executeDistribution(programId);
      setSuccess('Executing distribution... This may take a while.');
      await tx.wait();

      setSuccess('Distribution executed successfully!');
      await loadContractData();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      console.error('Error executing distribution:', err);
      setError('Failed to execute distribution: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Register as Verifier
  const registerVerifier = async (e) => {
    e.preventDefault();
    if (!contract) return;

    try {
      setLoading(true);
      setError('');

      const tx = await contract.registerVerifier(
        verifierForm.organization,
        verifierForm.maxLevel
      );

      setSuccess('Registering as verifier... Please wait.');
      await tx.wait();

      setSuccess('Registered! Wait for owner activation.');
      setVerifierForm({
        organization: '',
        maxLevel: '1'
      });

      await loadContractData();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      console.error('Error registering verifier:', err);
      setError('Failed to register: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Effects
  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length > 0) {
          window.location.reload();
        } else {
          setAccount(null);
        }
      });

      window.ethereum.on('chainChanged', () => {
        window.location.reload();
      });
    }
  }, []);

  useEffect(() => {
    if (contract && account) {
      loadContractData();
    }
  }, [contract, account]);

  // Render Functions
  const renderDashboard = () => (
    <div className="container">
      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">
            <span>📊</span> Total Programs
          </div>
          <div className="stat-value">{stats.totalPrograms}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">
            <span>👥</span> Total Beneficiaries
          </div>
          <div className="stat-value">{stats.totalBeneficiaries}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">
            <span>💰</span> Total Distributed
          </div>
          <div className="stat-value">{formatCelo(stats.totalDistributed)} CELO</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">
            <span>🎯</span> Distributions Made
          </div>
          <div className="stat-value">{stats.totalDistributions}</div>
        </div>
      </div>

      {/* User Info */}
      {beneficiaryData && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">👤 Your Beneficiary Profile</h2>
            <span className="badge badge-success">
              {getBeneficiaryStatusName(beneficiaryData.status)}
            </span>
          </div>
          <div className="list-item-content">
            <div className="list-item-row">
              <span className="list-item-label">Name:</span>
              <span className="list-item-value">{beneficiaryData.name}</span>
            </div>
            <div className="list-item-row">
              <span className="list-item-label">Verification:</span>
              <span className="badge badge-info">
                {getVerificationLevelName(beneficiaryData.verificationLevel)}
              </span>
            </div>
            <div className="list-item-row">
              <span className="list-item-label">Total Received:</span>
              <span className="list-item-value text-success">
                {formatCelo(beneficiaryData.totalReceived)} CELO
              </span>
            </div>
            <div className="list-item-row">
              <span className="list-item-label">Distributions:</span>
              <span className="list-item-value">{beneficiaryData.distributionCount}</span>
            </div>
            <div className="list-item-row">
              <span className="list-item-label">Weight / Tier:</span>
              <span className="list-item-value">
                {beneficiaryData.weight} / {beneficiaryData.tier}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Programs List */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">🎯 Active Programs</h2>
        </div>
        {programs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <div className="empty-state-text">No programs yet</div>
            <div className="empty-state-subtext">
              Create a new UBI program to get started
            </div>
          </div>
        ) : (
          <div className="list-grid">
            {programs.map((program) => (
              <div key={program.programId} className="list-item">
                <div className="list-item-header">
                  <div>
                    <div className="list-item-title">{program.name}</div>
                    <div className="text-sm text-secondary">{program.description}</div>
                  </div>
                  <span
                    className="badge"
                    style={{
                      background: getStatusColor(program.status, 'program')
                    }}
                  >
                    {getProgramStatusName(program.status)}
                  </span>
                </div>

                <div className="list-item-content">
                  <div className="list-item-row">
                    <span className="list-item-label">Distribution Amount:</span>
                    <span className="list-item-value text-success">
                      {formatCelo(program.distributionAmount)} CELO
                    </span>
                  </div>
                  <div className="list-item-row">
                    <span className="list-item-label">Beneficiaries:</span>
                    <span className="list-item-value">
                      {program.beneficiaryCount}
                      {program.maxBeneficiaries > 0 && ` / ${program.maxBeneficiaries}`}
                    </span>
                  </div>
                  <div className="list-item-row">
                    <span className="list-item-label">Method:</span>
                    <span className="list-item-value">
                      {getDistributionMethodName(program.method)}
                    </span>
                  </div>
                  <div className="list-item-row">
                    <span className="list-item-label">Next Distribution:</span>
                    <span className="list-item-value">
                      {formatTimeRemaining(program.nextDistribution)}
                    </span>
                  </div>
                  <div className="list-item-row">
                    <span className="list-item-label">Remaining Funds:</span>
                    <span className="list-item-value">
                      {formatCelo(program.totalFunding)} CELO
                    </span>
                  </div>
                  <div className="list-item-row">
                    <span className="list-item-label">Distributions Made:</span>
                    <span className="list-item-value">{program.distributionCount}</span>
                  </div>
                </div>

                {program.beneficiaryCount > 0 && (
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.min(
                          (estimateRemainingDistributions(
                            program.totalFunding,
                            program.distributionAmount,
                            program.beneficiaryCount,
                            stats.platformFeePercent
                          ) / 10) * 100,
                          100
                        )}%`
                      }}
                    ></div>
                  </div>
                )}

                <div className="list-item-actions">
                  {beneficiaryData &&
                    beneficiaryData.status === 1 &&
                    program.status === 0 && (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => enrollInProgram(program.programId)}
                        disabled={loading}
                      >
                        📝 Enroll
                      </button>
                    )}
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => fundProgram(program.programId)}
                    disabled={loading}
                  >
                    💰 Fund
                  </button>
                  {(account?.toLowerCase() === program.admin.toLowerCase() ||
                    isOwner) && (
                    <button
                      className="btn btn-info btn-sm"
                      onClick={() => executeDistribution(program.programId)}
                      disabled={loading || program.status !== 0}
                    >
                      🎯 Distribute
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderCreateProgram = () => (
    <div className="container">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">➕ Create UBI Program</h2>
        </div>
        <form onSubmit={createProgram}>
          <div className="form-grid">
            <div className="form-group full-width">
              <label>Program Name *</label>
              <input
                type="text"
                value={programForm.name}
                onChange={(e) =>
                  setProgramForm({ ...programForm, name: e.target.value })
                }
                required
                placeholder="e.g., Community Basic Income"
              />
            </div>

            <div className="form-group full-width">
              <label>Description *</label>
              <textarea
                value={programForm.description}
                onChange={(e) =>
                  setProgramForm({ ...programForm, description: e.target.value })
                }
                required
                placeholder="Describe your UBI program..."
              />
            </div>

            <div className="form-group">
              <label>Distribution Amount (CELO) *</label>
              <input
                type="number"
                step="0.01"
                min={MIN_DISTRIBUTION_AMOUNT}
                value={programForm.distributionAmount}
                onChange={(e) =>
                  setProgramForm({
                    ...programForm,
                    distributionAmount: e.target.value
                  })
                }
                required
                placeholder="10"
              />
              <span className="input-hint">Amount per beneficiary per period</span>
            </div>

            <div className="form-group">
              <label>Distribution Period *</label>
              <select
                value={programForm.distributionPeriod}
                onChange={(e) =>
                  setProgramForm({
                    ...programForm,
                    distributionPeriod: e.target.value
                  })
                }
                required
              >
                {getPeriodOptions().map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Distribution Method *</label>
              <select
                value={programForm.method}
                onChange={(e) =>
                  setProgramForm({ ...programForm, method: e.target.value })
                }
                required
              >
                <option value="0">Equal</option>
                <option value="1">Weighted</option>
                <option value="2">Tiered</option>
                <option value="3">Need-Based</option>
              </select>
            </div>

            <div className="form-group">
              <label>Required Verification Level *</label>
              <select
                value={programForm.requiredLevel}
                onChange={(e) =>
                  setProgramForm({
                    ...programForm,
                    requiredLevel: e.target.value
                  })
                }
                required
              >
                <option value="0">None</option>
                <option value="1">Basic</option>
                <option value="2">Advanced</option>
                <option value="3">Government</option>
              </select>
            </div>

            <div className="form-group">
              <label>Max Beneficiaries *</label>
              <input
                type="number"
                min="0"
                value={programForm.maxBeneficiaries}
                onChange={(e) =>
                  setProgramForm({
                    ...programForm,
                    maxBeneficiaries: e.target.value
                  })
                }
                required
                placeholder="0 for unlimited"
              />
              <span className="input-hint">0 for unlimited</span>
            </div>

            <div className="form-group">
              <label>Initial Funding (CELO) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={programForm.initialFunding}
                onChange={(e) =>
                  setProgramForm({
                    ...programForm,
                    initialFunding: e.target.value
                  })
                }
                required
                placeholder="100"
              />
              <span className="input-hint">
                Recommended: {formatCelo(
                  calculateDistributionCost(
                    programForm.distributionAmount || '0',
                    programForm.maxBeneficiaries || 10,
                    stats.platformFeePercent
                  ).totalCost * 10
                )} CELO for 10 distributions
              </span>
            </div>
          </div>

          <div className="info-box mt-3">
            <div className="info-box-title">💡 Cost Estimate</div>
            {programForm.distributionAmount && programForm.maxBeneficiaries > 0 && (
              <div>
                <p>
                  Distribution Cost: {formatCelo(programForm.distributionAmount * programForm.maxBeneficiaries)} CELO
                </p>
                <p>
                  Platform Fee ({stats.platformFeePercent}%): {formatCelo(programForm.distributionAmount * programForm.maxBeneficiaries * (stats.platformFeePercent / 100))} CELO
                </p>
                <p>
                  <strong>
                    Total per Distribution: {formatCelo(
                      calculateDistributionCost(
                        programForm.distributionAmount,
                        programForm.maxBeneficiaries,
                        stats.platformFeePercent
                      ).totalCost
                    )} CELO
                  </strong>
                </p>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg w-full mt-3"
            disabled={loading}
          >
            {loading ? '⏳ Creating...' : '➕ Create Program'}
          </button>
        </form>
      </div>
    </div>
  );

  const renderBeneficiary = () => (
    <div className="container">
      {!beneficiaryData ? (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">👤 Register as Beneficiary</h2>
          </div>
          <form onSubmit={registerBeneficiary}>
            <div className="form-grid">
              <div className="form-group full-width">
                <label>Full Name *</label>
                <input
                  type="text"
                  value={beneficiaryForm.name}
                  onChange={(e) =>
                    setBeneficiaryForm({ ...beneficiaryForm, name: e.target.value })
                  }
                  required
                  placeholder="John Doe"
                />
              </div>

              <div className="form-group full-width">
                <label>Identification Hash *</label>
                <input
                  type="text"
                  value={beneficiaryForm.identificationHash}
                  onChange={(e) =>
                    setBeneficiaryForm({
                      ...beneficiaryForm,
                      identificationHash: e.target.value
                    })
                  }
                  required
                  placeholder="QmIPFSHashOfEncryptedID"
                />
                <span className="input-hint">
                  IPFS hash of your encrypted ID document
                </span>
              </div>

              <div className="form-group full-width">
                <label>Contact Information *</label>
                <input
                  type="text"
                  value={beneficiaryForm.contactInfo}
                  onChange={(e) =>
                    setBeneficiaryForm({
                      ...beneficiaryForm,
                      contactInfo: e.target.value
                    })
                  }
                  required
                  placeholder="email@example.com"
                />
              </div>
            </div>

            <div className="alert alert-info mt-3">
              <span>ℹ️</span>
              <div>
                After registration, you'll need to be verified by an authorized
                verifier before you can enroll in UBI programs.
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg w-full mt-3"
              disabled={loading}
            >
              {loading ? '⏳ Registering...' : '📝 Register'}
            </button>
          </form>
        </div>
      ) : (
        <div>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">👤 Your Beneficiary Profile</h2>
              <span
                className="badge"
                style={{
                  background: getStatusColor(
                    beneficiaryData.status,
                    'beneficiary'
                  )
                }}
              >
                {getBeneficiaryStatusName(beneficiaryData.status)}
              </span>
            </div>
            <div className="list-item-content">
              <div className="list-item-row">
                <span className="list-item-label">Name:</span>
                <span className="list-item-value">{beneficiaryData.name}</span>
              </div>
              <div className="list-item-row">
                <span className="list-item-label">Verification Level:</span>
                <span
                  className="badge"
                  style={{
                    background: getStatusColor(
                      beneficiaryData.verificationLevel,
                      'verification'
                    )
                  }}
                >
                  {getVerificationLevelName(beneficiaryData.verificationLevel)}
                </span>
              </div>
              <div className="list-item-row">
                <span className="list-item-label">Total Received:</span>
                <span className="list-item-value text-success">
                  {formatCelo(beneficiaryData.totalReceived)} CELO
                </span>
              </div>
              <div className="list-item-row">
                <span className="list-item-label">Distributions Received:</span>
                <span className="list-item-value">
                  {beneficiaryData.distributionCount}
                </span>
              </div>
              <div className="list-item-row">
                <span className="list-item-label">Weight:</span>
                <span className="list-item-value">{beneficiaryData.weight}</span>
              </div>
              <div className="list-item-row">
                <span className="list-item-label">Tier:</span>
                <span className="list-item-value">{beneficiaryData.tier}</span>
              </div>
              <div className="list-item-row">
                <span className="list-item-label">Last Distribution:</span>
                <span className="list-item-value">
                  {beneficiaryData.lastDistributionTime
                    ? formatDate(beneficiaryData.lastDistributionTime)
                    : 'Never'}
                </span>
              </div>
              <div className="list-item-row">
                <span className="list-item-label">Registered:</span>
                <span className="list-item-value">
                  {formatDate(beneficiaryData.registeredAt)}
                </span>
              </div>
            </div>
          </div>

          {beneficiaryData.status === 0 && (
            <div className="alert alert-warning">
              <span>⚠️</span>
              <div>
                Your account is pending verification. Please contact an authorized
                verifier to verify your identity.
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const renderVerifier = () => (
    <div className="container">
      {!verifierData ? (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">🔐 Register as Verifier</h2>
          </div>
          <form onSubmit={registerVerifier}>
            <div className="form-grid">
              <div className="form-group full-width">
                <label>Organization Name *</label>
                <input
                  type="text"
                  value={verifierForm.organization}
                  onChange={(e) =>
                    setVerifierForm({
                      ...verifierForm,
                      organization: e.target.value
                    })
                  }
                  required
                  placeholder="ID Verification Inc."
                />
              </div>

              <div className="form-group">
                <label>Maximum Verification Level *</label>
                <select
                  value={verifierForm.maxLevel}
                  onChange={(e) =>
                    setVerifierForm({ ...verifierForm, maxLevel: e.target.value })
                  }
                  required
                >
                  <option value="1">Basic</option>
                  <option value="2">Advanced</option>
                  <option value="3">Government</option>
                </select>
              </div>
            </div>

            <div className="alert alert-info mt-3">
              <span>ℹ️</span>
              <div>
                After registration, the contract owner must activate your verifier
                account before you can verify beneficiaries.
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg w-full mt-3"
              disabled={loading}
            >
              {loading ? '⏳ Registering...' : '🔐 Register as Verifier'}
            </button>
          </form>
        </div>
      ) : (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">🔐 Your Verifier Profile</h2>
            <span
              className="badge"
              style={{
                background: verifierData.isActive ? '#10b981' : '#f59e0b'
              }}
            >
              {verifierData.isActive ? 'Active' : 'Pending Activation'}
            </span>
          </div>
          <div className="list-item-content">
            <div className="list-item-row">
              <span className="list-item-label">Organization:</span>
              <span className="list-item-value">{verifierData.organization}</span>
            </div>
            <div className="list-item-row">
              <span className="list-item-label">Max Verification Level:</span>
              <span className="badge badge-info">
                {getVerificationLevelName(verifierData.maxLevel)}
              </span>
            </div>
            <div className="list-item-row">
              <span className="list-item-label">Verifications Made:</span>
              <span className="list-item-value">
                {verifierData.verificationCount}
              </span>
            </div>
            <div className="list-item-row">
              <span className="list-item-label">Registered:</span>
              <span className="list-item-value">
                {formatDate(verifierData.registeredAt)}
              </span>
            </div>
          </div>

          {!verifierData.isActive && (
            <div className="alert alert-warning mt-3">
              <span>⚠️</span>
              <div>
                Your verifier account is pending activation by the contract owner.
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  // Main Render
  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-content">
          <div className="logo-section">
            <div className="logo">🌍</div>
            <div className="header-title">
              <h1>UBI Distribution</h1>
              <p>Universal Basic Income on Celo</p>
            </div>
          </div>

          <div className="wallet-section">
            <div className="network-badge">
              <span>🌐</span> Celo Sepolia
            </div>
            {!account ? (
              <button className="connect-btn" onClick={connectWallet} disabled={loading}>
                {loading ? '⏳ Connecting...' : '🔗 Connect Wallet'}
              </button>
            ) : (
              <div className="wallet-info">
                <span>💰 {formatCelo(balance)} CELO</span>
                <span>📍 {formatAddress(account)}</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Alerts */}
      {error && (
        <div className="container">
          <div className="alert alert-danger">
            <span>❌</span>
            <div>{error}</div>
          </div>
        </div>
      )}

      {success && (
        <div className="container">
          <div className="alert alert-success">
            <span>✅</span>
            <div>{success}</div>
          </div>
        </div>
      )}

      {!account ? (
        <div className="container">
          <div className="card text-center">
            <div className="empty-state">
              <div className="empty-state-icon">🔒</div>
              <div className="empty-state-text">Welcome to UBI Distribution</div>
              <div className="empty-state-subtext">
                Connect your wallet to access the Universal Basic Income platform
              </div>
              <button
                className="btn btn-primary btn-lg mt-3"
                onClick={connectWallet}
              >
                🔗 Connect Wallet
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Navigation */}
          <nav className="nav-tabs">
            <button
              className={`tab ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              <span>📊</span> Dashboard
            </button>
            <button
              className={`tab ${activeTab === 'create' ? 'active' : ''}`}
              onClick={() => setActiveTab('create')}
            >
              <span>➕</span> Create Program
            </button>
            <button
              className={`tab ${activeTab === 'beneficiary' ? 'active' : ''}`}
              onClick={() => setActiveTab('beneficiary')}
            >
              <span>👤</span> Beneficiary
            </button>
            <button
              className={`tab ${activeTab === 'verifier' ? 'active' : ''}`}
              onClick={() => setActiveTab('verifier')}
            >
              <span>🔐</span> Verifier
            </button>
          </nav>

          {/* Content */}
          {loading && activeTab === 'dashboard' ? (
            <div className="loading">
              <div className="spinner"></div>
              <p>Loading data...</p>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && renderDashboard()}
              {activeTab === 'create' && renderCreateProgram()}
              {activeTab === 'beneficiary' && renderBeneficiary()}
              {activeTab === 'verifier' && renderVerifier()}
            </>
          )}
        </>
      )}

      {/* Footer */}
      <div className="container text-center mt-4">
        <p className="text-secondary text-sm">
          Contract: <a href={getExplorerUrl(CONTRACT_ADDRESS)} target="_blank" rel="noopener noreferrer" style={{color: 'var(--primary-color)'}}>
            {formatAddress(CONTRACT_ADDRESS)}
          </a>
        </p>
        <p className="text-secondary text-sm">
          Built on Celo Blockchain for Financial Inclusion 🌍
        </p>
      </div>
    </div>
  );
}

export default App;
