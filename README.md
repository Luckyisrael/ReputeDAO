# ReputeDAO - Advanced Reputation Management System for DAOs

ReputeDAO is a Solana-based smart contract system designed to provide comprehensive reputation management for decentralized autonomous organizations (DAOs). It enables tracking, awarding, and managing reputation scores across different categories, with advanced features to prevent gaming and encourage positive contributions.

## Features

- **User Profiles**: Track reputation scores, activity streaks, and achievements
- **Category-Based Reputation**: Separate reputation scores for different contribution areas
- **Voting System**: Upvote/downvote users with stake requirements
- **Seasons/Epochs**: Regular leaderboard snapshots and reputation resets
- **Anti-Gaming Measures**: Cooldown periods, stake requirements, and abuse detection
- **Reputation Decay**: Inactive users lose reputation over time
- **Streak Bonuses**: Reward consistent participation
- **Achievement System**: Milestone-based rewards
- **Cross-DAO Reputation**: Import reputation from other DAOs (with verification)
- **Admin Controls**: Configuration updates, emergency pause, and user banning

## Architecture

The program is built using the Anchor framework and consists of the following main components:

### Data Structures

1. **DAOConfig**: Global configuration for the DAO
2. **UserProfile**: User-specific reputation data
3. **ReputationCategory**: Different categories for reputation scoring
4. **VotingRecord**: Records of votes between users
5. **Season**: Epoch data with leaderboards

### Key Instructions

1. `initialize_dao`: Set up the DAO with initial configuration
2. `add_reputation_category`: Create new reputation categories
3. `vote_user`: Vote for users in specific categories
4. `claim_reputation_rewards`: Claim reputation from votes
5. `start_new_season`: Begin a new epoch and snapshot leaderboards
6. `update_user_reputation`: Apply reputation decay
7. `stake_reputation`: Stake reputation for higher voting power
8. `emergency_pause`: Admin function to pause operations
9. `ban_user`: Admin function to ban abusive users
10. `import_reputation`: Import reputation from other DAOs
11. `award_achievement`: Award achievements for milestones

## Reputation Mechanics

### Scoring

- Users earn points through votes from other users
- Points vary by category and are affected by multipliers
- Streak bonuses increase points for consistent activity
- Achievements provide bonus points

### Decay

- Reputation decays by a configurable percentage per week of inactivity
- Activity streaks reset after periods of inactivity
- This encourages continuous participation

### Anti-Gaming

- Cooldown periods between votes from the same user
- Minimum token stake required for voting
- Maximum daily points any user can award
- Slashing mechanism for staked reputation

## Getting Started

### Prerequisites

- Solana CLI
- Anchor Framework
- Node.js and npm/yarn

### Installation

1. Clone the repository
```bash
git clone https://github.com/yourusername/repute-dao.git
cd repute-dao
```

2. Install dependencies
```bash
yarn install
```

3. Build the program
```bash
anchor build
```

4. Test the program
```bash
anchor test
```

### Deployment

1. Update the program ID in `Anchor.toml` and `lib.rs`
2. Deploy to Solana
```bash
anchor deploy
```

## Usage Examples

### Initialize the DAO

```typescript
await program.methods
  .initializeDao(
    new anchor.BN(100), // minStake
    3600, // cooldownPeriod (1 hour)
    5, // decayRate (5% per week)
    2592000, // seasonDuration (30 days)
    100, // maxDailyPoints
    5 // streakBonusMultiplier
  )
  .accounts({
    daoConfig: daoConfigPDA,
    initialSeason: initialSeasonPDA,
    tokenMint: tokenMint.publicKey,
    admin: admin.publicKey,
    systemProgram: anchor.web3.SystemProgram.programId,
  })
  .rpc();
```

### Vote for a User

```typescript
await program.methods
  .voteUser(
    10, // points
    new anchor.BN(100), // stakeAmount
    new anchor.BN(1) // voteId
  )
  .accounts({
    daoConfig: daoConfigPDA,
    voter: voter.publicKey,
    voterProfile: voterProfilePDA,
    targetProfile: userProfilePDA,
    target: user.publicKey,
    category: categoryPDA,
    categoryId: 1,
    votingRecord: votingRecordPDA,
    systemProgram: anchor.web3.SystemProgram.programId,
  })
  .signers([voter])
  .rpc();
```

## Security Considerations

- **Access Control**: Only admins can perform administrative functions
- **Stake Requirements**: Prevent spam voting with minimum stake
- **Cooldown Periods**: Prevent rapid voting from the same user
- **Validation Checks**: Ensure all operations are valid and secure
- **Emergency Pause**: Allow admins to pause operations in case of issues

## License

This project is licensed under the Apache License 2.0 - see the LICENSE file for details.