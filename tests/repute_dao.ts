import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { ReputeDao } from "../target/types/repute_dao";
import { expect } from "chai";
import { PublicKey } from "@solana/web3.js";

describe("ReputeDAO", () => {
  // Configure the client to use the local cluster
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.ReputeDao as Program<ReputeDao>;
  const admin = provider.wallet;
  
  // Mock token mint
  const tokenMint = anchor.web3.Keypair.generate();
  
  // PDAs
  const daoConfigPDA = PublicKey.findProgramAddressSync(
    [Buffer.from("dao-config")],
    program.programId
  )[0];
  
  // Fix: Use string-based seed for initial season
  const initialSeasonPDA = PublicKey.findProgramAddressSync(
    [Buffer.from("season"), Buffer.from("000001")],
    program.programId
  )[0];
  
  // Test configuration values
  const minStake = new anchor.BN(100);
  const cooldownPeriod = 3600; // 1 hour in seconds
  const decayRate = 5; // 5% decay per week
  const seasonDuration = new anchor.BN(2592000); // 30 days in seconds (BN for u64)
  const maxDailyPoints = 100;
  const streakBonusMultiplier = 5;
  
  // Test category
  const categoryId = 1;
  const categoryPDA = PublicKey.findProgramAddressSync(
    [Buffer.from("reputation-category"), Buffer.from(categoryId.toString())],
    program.programId
  )[0];
  
  // Test user
  const user = anchor.web3.Keypair.generate();
  const userProfilePDA = PublicKey.findProgramAddressSync(
    [Buffer.from("user-profile"), user.publicKey.toBuffer()],
    program.programId
  )[0];
  
  // Test voter
  const voter = anchor.web3.Keypair.generate();
  const voterProfilePDA = PublicKey.findProgramAddressSync(
    [Buffer.from("user-profile"), voter.publicKey.toBuffer()],
    program.programId
  )[0];
  
  // Test vote
  const voteId = new anchor.BN(1);
  const votingRecordPDA = PublicKey.findProgramAddressSync(
    [
      Buffer.from("voting-record"),
      voter.publicKey.toBuffer(),
      user.publicKey.toBuffer(),
      voteId.toArrayLike(Buffer, "le", 8)
    ],
    program.programId
  )[0];
  
  // Fund accounts with SOL
  before(async () => {
    // Airdrop SOL to admin
    const signature = await provider.connection.requestAirdrop(
      admin.publicKey,
      2 * anchor.web3.LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(signature);
    
    // Fund test accounts
    const fundAccounts = async (account: anchor.web3.Keypair) => {
      const tx = new anchor.web3.Transaction().add(
        anchor.web3.SystemProgram.transfer({
          fromPubkey: admin.publicKey,
          toPubkey: account.publicKey,
          lamports: anchor.web3.LAMPORTS_PER_SOL / 10,
        })
      );
      await provider.sendAndConfirm(tx);
    };
    
    await fundAccounts(user);
    await fundAccounts(voter);
  });
  
  it("Initializes user profiles", async () => {
    // Initialize user profile
    await program.methods
      .initializeUserProfile()
      .accounts({
        userProfile: userProfilePDA,
        user: user.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc();
    
    // Initialize voter profile
    await program.methods
      .initializeUserProfile()
      .accounts({
        userProfile: voterProfilePDA,
        user: voter.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .signers([voter])
      .rpc();
    
    // Verify profiles were created
    const userProfile = await program.account.userProfile.fetch(userProfilePDA);
    const voterProfile = await program.account.userProfile.fetch(voterProfilePDA);
    
    expect(userProfile.wallet.toString()).to.equal(user.publicKey.toString());
    expect(voterProfile.wallet.toString()).to.equal(voter.publicKey.toString());
  });
  
  it("Initializes the DAO", async () => {
    await program.methods
      .initializeDao(
        minStake,
        cooldownPeriod,
        decayRate,
        seasonDuration,
        maxDailyPoints,
        streakBonusMultiplier
      )
      .accounts({
        daoConfig: daoConfigPDA,
        initialSeason: initialSeasonPDA,
        tokenMint: tokenMint.publicKey,
        admin: admin.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();
    
    // Verify DAO config
    const daoConfig = await program.account.daoConfig.fetch(daoConfigPDA);
    expect(daoConfig.admin.toString()).to.equal(admin.publicKey.toString());
    expect(daoConfig.minStake.toString()).to.equal(minStake.toString());
    expect(daoConfig.cooldownPeriod).to.equal(cooldownPeriod);
    expect(daoConfig.decayRate).to.equal(decayRate);
    expect(daoConfig.seasonDuration.toString()).to.equal(seasonDuration.toString());
    expect(daoConfig.maxDailyPoints).to.equal(maxDailyPoints);
    expect(daoConfig.streakBonusMultiplier).to.equal(streakBonusMultiplier);
    expect(daoConfig.isPaused).to.be.false;
    expect(daoConfig.currentSeasonId).to.equal(1);
    
    // Verify initial season
    const season = await program.account.season.fetch(initialSeasonPDA);
    expect(season.id).to.equal(1);
    expect(season.isActive).to.be.true;
  });
  
  it("Adds a reputation category", async () => {
    await program.methods
      .addReputationCategory(
        categoryId,
        "Governance",
        500, // base points
        2, // multiplier
        "Participation in governance activities"
      )
      .accounts({
        daoConfig: daoConfigPDA,
        category: categoryPDA,
        admin: admin.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();
    
    // Verify category
    const category = await program.account.reputationCategory.fetch(categoryPDA);
    expect(category.id).to.equal(categoryId);
    expect(category.name).to.equal("Governance");
    expect(category.basePoints).to.equal(500);
    expect(category.multiplier).to.equal(2);
    expect(category.description).to.equal("Participation in governance activities");
    expect(category.isActive).to.be.true;
  });
  
  it("Votes for a user", async () => {
    const points = 10;
    const stakeAmount = new anchor.BN(100);
    
    await program.methods
      .voteUser(
        points,
        stakeAmount,
        voteId,
        categoryId
      )
      .accounts({
        daoConfig: daoConfigPDA,
        voter: voter.publicKey,
        voterProfile: voterProfilePDA,
        targetProfile: userProfilePDA,
        target: user.publicKey,
        category: categoryPDA,
        votingRecord: votingRecordPDA,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .signers([voter])
      .rpc();
    
    // Verify voting record
    const votingRecord = await program.account.votingRecord.fetch(votingRecordPDA);
    expect(votingRecord.voter.toString()).to.equal(voter.publicKey.toString());
    expect(votingRecord.target.toString()).to.equal(user.publicKey.toString());
    expect(votingRecord.categoryId).to.equal(categoryId);
    expect(votingRecord.points).to.equal(points);
    expect(votingRecord.stakeAmount.toString()).to.equal(stakeAmount.toString());
    expect(votingRecord.voteId.toString()).to.equal(voteId.toString());
    expect(votingRecord.isClaimed).to.be.false;
    
    // Verify voter profile was updated
    const voterProfile = await program.account.userProfile.fetch(voterProfilePDA);
    expect(voterProfile.dailyPointsUsed).to.equal(points);
    expect(voterProfile.currentStreak).to.be.greaterThanOrEqual(1);
  });
  
  it("Claims reputation rewards", async () => {
    await program.methods
      .claimReputationRewards(voteId)
      .accounts({
        daoConfig: daoConfigPDA,
        user: user.publicKey,
        userProfile: userProfilePDA,
        votingRecord: votingRecordPDA,
        voter: voter.publicKey,
      })
      .signers([user])
      .rpc();
    
    // Verify user profile
    const userProfile = await program.account.userProfile.fetch(userProfilePDA);
    expect(userProfile.wallet.toString()).to.equal(user.publicKey.toString());
    expect(userProfile.totalReputation.toNumber()).to.be.greaterThan(0);
    
    // Verify voting record
    const votingRecord = await program.account.votingRecord.fetch(votingRecordPDA);
    expect(votingRecord.isClaimed).to.be.true;
    
    // Verify category score was updated
    expect(userProfile.categoryScores.length).to.be.greaterThan(0);
    const categoryScore = userProfile.categoryScores.find(cs => cs.categoryId === categoryId);
    expect(categoryScore).to.not.be.undefined;
    expect(categoryScore!.score.toNumber()).to.be.greaterThan(0);
  });
  
  it("Updates DAO configuration", async () => {
    const newMinStake = new anchor.BN(200);
    const newCooldownPeriod = 7200; // 2 hours
    
    await program.methods
      .updateDaoConfig(
        newMinStake,
        newCooldownPeriod,
        decayRate,
        seasonDuration,
        maxDailyPoints,
        streakBonusMultiplier
      )
      .accounts({
        daoConfig: daoConfigPDA,
        admin: admin.publicKey,
      })
      .rpc();
    
    // Verify updated config
    const daoConfig = await program.account.daoConfig.fetch(daoConfigPDA);
    expect(daoConfig.minStake.toString()).to.equal(newMinStake.toString());
    expect(daoConfig.cooldownPeriod).to.equal(newCooldownPeriod);
  });
  
  it("Emergency pauses the DAO", async () => {
    await program.methods
      .emergencyPause(true)
      .accounts({
        daoConfig: daoConfigPDA,
        admin: admin.publicKey,
      })
      .rpc();
    
    // Verify DAO is paused
    const daoConfig = await program.account.daoConfig.fetch(daoConfigPDA);
    expect(daoConfig.isPaused).to.be.true;
    
    // Unpause for further tests
    await program.methods
      .emergencyPause(false)
      .accounts({
        daoConfig: daoConfigPDA,
        admin: admin.publicKey,
      })
      .rpc();
    
    // Verify DAO is unpaused
    const unpausedConfig = await program.account.daoConfig.fetch(daoConfigPDA);
    expect(unpausedConfig.isPaused).to.be.false;
  });
  
  it("Stakes reputation", async () => {
    const stakeAmount = new anchor.BN(5);
    
    // Get initial reputation
    const initialProfile = await program.account.userProfile.fetch(userProfilePDA);
    const initialReputation = initialProfile.totalReputation.toNumber();
    
    await program.methods
      .stakeReputation(stakeAmount)
      .accounts({
        daoConfig: daoConfigPDA,
        user: user.publicKey,
        userProfile: userProfilePDA,
      })
      .signers([user])
      .rpc();
    
    // Verify staked reputation
    const userProfile = await program.account.userProfile.fetch(userProfilePDA);
    expect(userProfile.totalReputation.toNumber()).to.equal(
      initialReputation - stakeAmount.toNumber()
    );
    expect(userProfile.stakedReputation.toString()).to.equal(stakeAmount.toString());
  });
  
  it("Updates user reputation with decay", async () => {
    // Get initial reputation
    const initialProfile = await program.account.userProfile.fetch(userProfilePDA);
    const initialReputation = initialProfile.totalReputation.toNumber();
    
    await program.methods
      .updateUserReputation()
      .accounts({
        daoConfig: daoConfigPDA,
        userProfile: userProfilePDA,
        wallet: user.publicKey,
      })
      .rpc();
    
    // Since the user was recently active, reputation should not decay significantly
    const updatedProfile = await program.account.userProfile.fetch(userProfilePDA);
    // For recently active users, there should be no decay
    expect(updatedProfile.totalReputation.toNumber()).to.equal(initialReputation);
  });
  
  it("Awards achievement", async () => {
    const achievementId = 1;
    const achievementName = "First Vote";
    const achievementDescription = "Received your first vote";
    const threshold = 1; // Low threshold since we have some reputation
    const bonusPoints = 50;
    
    await program.methods
      .awardAchievement(
        achievementId,
        achievementName,
        achievementDescription,
        new anchor.BN(threshold),
        bonusPoints
      )
      .accounts({
        daoConfig: daoConfigPDA,
        userProfile: userProfilePDA,
        wallet: user.publicKey,
      })
      .rpc();
    
    // Verify achievement was awarded
    const userProfile = await program.account.userProfile.fetch(userProfilePDA);
    expect(userProfile.achievements.length).to.be.greaterThan(0);
    
    const achievement = userProfile.achievements.find(a => a.id === achievementId);
    expect(achievement).to.not.be.undefined;
    expect(achievement!.name).to.equal(achievementName);
    expect(achievement!.description).to.equal(achievementDescription);
    expect(achievement!.isEarned).to.be.true;
    expect(achievement!.bonusPoints).to.equal(bonusPoints);
  });
});