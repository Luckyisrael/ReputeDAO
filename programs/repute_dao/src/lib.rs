use anchor_lang::prelude::*;

declare_id!("Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS");

#[program]
pub mod repute_dao {
    use super::*;

    // Initialize the DAO with admin wallet, token mint, and base configuration
    pub fn initialize_dao(
        ctx: Context<InitializeDAO>,
        min_stake: u64,
        cooldown_period: u32,
        decay_rate: u8,
        season_duration: u64,
        max_daily_points: u16,
        streak_bonus_multiplier: u8,
    ) -> Result<()> {
        let dao_config = &mut ctx.accounts.dao_config;
        
        dao_config.admin = ctx.accounts.admin.key();
        dao_config.token_mint = ctx.accounts.token_mint.key();
        dao_config.min_stake = min_stake;
        dao_config.cooldown_period = cooldown_period;
        dao_config.decay_rate = decay_rate;
        dao_config.season_duration = season_duration;
        dao_config.max_daily_points = max_daily_points;
        dao_config.streak_bonus_multiplier = streak_bonus_multiplier;
        dao_config.is_paused = false;
        dao_config.current_season_id = 1;
        
        // Initialize first season
        let current_timestamp = Clock::get()?.unix_timestamp;
        let season = &mut ctx.accounts.initial_season;
        season.id = 1;
        season.start_time = current_timestamp;
        season.end_time = current_timestamp + season_duration as i64;
        season.is_active = true;
        season.leaderboard = Vec::new();
        
        Ok(())
    }

    // Add a new reputation category with point values and multipliers
    pub fn add_reputation_category(
        ctx: Context<AddReputationCategory>,
        id: u8,
        name: String,
        base_points: u16,
        multiplier: u8,
        description: String,
    ) -> Result<()> {
        // Verify admin
        require!(
            ctx.accounts.admin.key() == ctx.accounts.dao_config.admin,
            ReputeDAOError::Unauthorized
        );
        
        // Check if DAO is paused
        require!(!ctx.accounts.dao_config.is_paused, ReputeDAOError::DAOPaused);
        
        let category = &mut ctx.accounts.category;
        category.id = id;
        category.name = name;
        category.base_points = base_points;
        category.multiplier = multiplier;
        category.description = description;
        category.is_active = true;
        
        Ok(())
    }

    // Remove an existing reputation category
    pub fn remove_reputation_category(ctx: Context<RemoveReputationCategory>) -> Result<()> {
        // Verify admin
        require!(
            ctx.accounts.admin.key() == ctx.accounts.dao_config.admin,
            ReputeDAOError::Unauthorized
        );
        
        // Check if DAO is paused
        require!(!ctx.accounts.dao_config.is_paused, ReputeDAOError::DAOPaused);
        
        let category = &mut ctx.accounts.category;
        category.is_active = false;
        
        Ok(())
    }

    // Upvote/downvote users in specific categories
    pub fn vote_user(
        ctx: Context<VoteUser>,
        points: i16,
        stake_amount: u64,
        vote_id: u64,
        category_id: u8,
    ) -> Result<()> {
        // Check if DAO is paused
        require!(!ctx.accounts.dao_config.is_paused, ReputeDAOError::DAOPaused);
        
        // Check if category is active
        require!(ctx.accounts.category.is_active, ReputeDAOError::CategoryNotFound);
        
        // Check if voter is banned
        require!(!ctx.accounts.voter_profile.is_banned, ReputeDAOError::UserBanned);
        
        // Check if target is banned
        require!(!ctx.accounts.target_profile.is_banned, ReputeDAOError::UserBanned);
        
        // Check if voter has enough stake
        require!(
            stake_amount >= ctx.accounts.dao_config.min_stake,
            ReputeDAOError::InsufficientStake
        );
        
        // Check cooldown period
        let current_time = Clock::get()?.unix_timestamp;
        require!(
            current_time > ctx.accounts.voter_profile.vote_cooldown,
            ReputeDAOError::CooldownPeriod
        );
        
        // Check daily points limit
        let day_start = current_time - (current_time % 86400);
        if day_start > ctx.accounts.voter_profile.daily_points_reset {
            ctx.accounts.voter_profile.daily_points_used = 0;
            ctx.accounts.voter_profile.daily_points_reset = day_start;
        }
        
        require!(
            ctx.accounts.voter_profile.daily_points_used + points.unsigned_abs() <= ctx.accounts.dao_config.max_daily_points,
            ReputeDAOError::MaxDailyPointsReached
        );
        
        // Update voter profile
        ctx.accounts.voter_profile.daily_points_used += points.unsigned_abs();
        ctx.accounts.voter_profile.vote_cooldown = current_time + ctx.accounts.dao_config.cooldown_period as i64;
        ctx.accounts.voter_profile.last_activity = current_time;
        
        // Update voter streak
        if day_start > ctx.accounts.voter_profile.last_activity - 86400 {
            ctx.accounts.voter_profile.current_streak += 1;
        } else if day_start > ctx.accounts.voter_profile.last_activity {
            ctx.accounts.voter_profile.current_streak = 1;
        }
        
        // Create voting record
        let voting_record = &mut ctx.accounts.voting_record;
        voting_record.voter = ctx.accounts.voter.key();
        voting_record.target = ctx.accounts.target.key();
        voting_record.category_id = category_id;
        voting_record.points = points;
        voting_record.timestamp = current_time;
        voting_record.stake_amount = stake_amount;
        voting_record.vote_id = vote_id;
        voting_record.is_claimed = false;
        
        Ok(())
    }

    // Claim reputation rewards based on accumulated votes
    pub fn claim_reputation_rewards(ctx: Context<ClaimReputationRewards>, _vote_id: u64) -> Result<()> {
        // Check if DAO is paused
        require!(!ctx.accounts.dao_config.is_paused, ReputeDAOError::DAOPaused);
        
        // Check if user is banned
        require!(!ctx.accounts.user_profile.is_banned, ReputeDAOError::UserBanned);
        
        // Check if vote is already claimed
        require!(!ctx.accounts.voting_record.is_claimed, ReputeDAOError::AlreadyVoted);
        
        // Check if user is the target of the vote
        require!(
            ctx.accounts.user.key() == ctx.accounts.voting_record.target,
            ReputeDAOError::Unauthorized
        );
        
        // Calculate points with streak bonus
        let streak_bonus = if ctx.accounts.user_profile.current_streak > 1 {
            let bonus_multiplier = ctx.accounts.dao_config.streak_bonus_multiplier as u16;
            let streak = ctx.accounts.user_profile.current_streak.min(10); // Cap streak bonus at 10 days
            (streak - 1) * bonus_multiplier
        } else {
            0
        };
        
        // Apply points to user's reputation
        let base_points = ctx.accounts.voting_record.points;
        let total_points = if base_points > 0 {
            base_points as i64 + streak_bonus as i64
        } else {
            base_points as i64
        };
        
        ctx.accounts.user_profile.total_reputation += total_points;
        
        // Update category score with reduced stack usage
        let category_id = ctx.accounts.voting_record.category_id;
        let mut found_category = false;
        
        // Use iterator to avoid stack issues with large Vec operations
        for category_score in ctx.accounts.user_profile.category_scores.iter_mut() {
            if category_score.category_id == category_id {
                category_score.score += total_points;
                found_category = true;
                break;
            }
        }
        
        // If category doesn't exist, create it
        if !found_category {
            let new_category = CategoryScore {
                category_id,
                score: total_points,
            };
            ctx.accounts.user_profile.category_scores.push(new_category);
        }
        
        // Mark vote as claimed
        ctx.accounts.voting_record.is_claimed = true;
        
        Ok(())
    }

    // Start new season/epoch and snapshot current leaderboards
    pub fn start_new_season(
        ctx: Context<StartNewSeason>,
        new_id: u16,
        leaderboard: Vec<LeaderboardEntry>,
    ) -> Result<()> {
        // Verify admin
        require!(
            ctx.accounts.admin.key() == ctx.accounts.dao_config.admin,
            ReputeDAOError::Unauthorized
        );
        
        // Check if DAO is paused
        require!(!ctx.accounts.dao_config.is_paused, ReputeDAOError::DAOPaused);
        
        // End current season
        let current_season = &mut ctx.accounts.current_season;
        current_season.is_active = false;
        current_season.leaderboard = leaderboard;
        
        // Start new season
        let new_season = &mut ctx.accounts.new_season;
        let current_timestamp = Clock::get()?.unix_timestamp;
        
        new_season.id = new_id;
        new_season.start_time = current_timestamp;
        new_season.end_time = current_timestamp + ctx.accounts.dao_config.season_duration as i64;
        new_season.is_active = true;
        new_season.leaderboard = Vec::new();
        
        // Update DAO config
        ctx.accounts.dao_config.current_season_id = new_id;
        
        Ok(())
    }

    // Update user reputation with decay mechanism
    pub fn update_user_reputation(ctx: Context<UpdateUserReputation>) -> Result<()> {
        // Check if DAO is paused
        require!(!ctx.accounts.dao_config.is_paused, ReputeDAOError::DAOPaused);
        
        // Check if user is banned
        require!(!ctx.accounts.user_profile.is_banned, ReputeDAOError::UserBanned);
        
        let current_time = Clock::get()?.unix_timestamp;
        let last_activity = ctx.accounts.user_profile.last_activity;
        
        // Calculate weeks since last activity
        let weeks_inactive = ((current_time - last_activity) / (7 * 86400)) as u8;
        
        // Apply decay if inactive for at least a week
        if weeks_inactive > 0 {
            let decay_rate = ctx.accounts.dao_config.decay_rate;
            let decay_factor = (100 - decay_rate).pow(weeks_inactive as u32) as f64 / 100.0_f64.powi(weeks_inactive as i32);
            
            // Apply decay to total reputation
            let new_reputation = (ctx.accounts.user_profile.total_reputation as f64 * decay_factor) as i64;
            ctx.accounts.user_profile.total_reputation = new_reputation;
            
            // Apply decay to category scores with reduced stack usage
            for category_score in ctx.accounts.user_profile.category_scores.iter_mut() {
                category_score.score = (category_score.score as f64 * decay_factor) as i64;
            }
            
            // Reset streak if inactive
            ctx.accounts.user_profile.current_streak = 0;
        }
        
        Ok(())
    }

    // Stake reputation points for higher voting power
    pub fn stake_reputation(ctx: Context<StakeReputation>, amount: u64) -> Result<()> {
        // Check if DAO is paused
        require!(!ctx.accounts.dao_config.is_paused, ReputeDAOError::DAOPaused);
        
        // Check if user is banned
        require!(!ctx.accounts.user_profile.is_banned, ReputeDAOError::UserBanned);
        
        // Check if user has enough reputation
        require!(
            ctx.accounts.user_profile.total_reputation >= amount as i64,
            ReputeDAOError::InsufficientStake
        );
        
        // Stake reputation
        ctx.accounts.user_profile.total_reputation -= amount as i64;
        ctx.accounts.user_profile.staked_reputation += amount;
        
        Ok(())
    }

    // Admin function to update configurations
    pub fn update_dao_config(
        ctx: Context<UpdateDAOConfig>,
        min_stake: u64,
        cooldown_period: u32,
        decay_rate: u8,
        season_duration: u64,
        max_daily_points: u16,
        streak_bonus_multiplier: u8,
    ) -> Result<()> {
        // Verify admin
        require!(
            ctx.accounts.admin.key() == ctx.accounts.dao_config.admin,
            ReputeDAOError::Unauthorized
        );
        
        let dao_config = &mut ctx.accounts.dao_config;
        
        dao_config.min_stake = min_stake;
        dao_config.cooldown_period = cooldown_period;
        dao_config.decay_rate = decay_rate;
        dao_config.season_duration = season_duration;
        dao_config.max_daily_points = max_daily_points;
        dao_config.streak_bonus_multiplier = streak_bonus_multiplier;
        
        Ok(())
    }

    // Admin function to pause the DAO operations
    pub fn emergency_pause(ctx: Context<EmergencyPause>, pause_state: bool) -> Result<()> {
        // Verify admin
        require!(
            ctx.accounts.admin.key() == ctx.accounts.dao_config.admin,
            ReputeDAOError::Unauthorized
        );
        
        ctx.accounts.dao_config.is_paused = pause_state;
        
        Ok(())
    }

    // Admin function to ban abusive users
    pub fn ban_user(ctx: Context<BanUser>, ban_state: bool) -> Result<()> {
        // Verify admin
        require!(
            ctx.accounts.admin.key() == ctx.accounts.dao_config.admin,
            ReputeDAOError::Unauthorized
        );
        
        ctx.accounts.user_profile.is_banned = ban_state;
        
        Ok(())
    }

    // Import reputation from another DAO (with verification)
    pub fn import_reputation(
        ctx: Context<ImportReputation>,
        verification_data: String,
        imported_score: i64,
    ) -> Result<()> {
        // Check if DAO is paused
        require!(!ctx.accounts.dao_config.is_paused, ReputeDAOError::DAOPaused);
        
        // Check if user is banned
        require!(!ctx.accounts.user_profile.is_banned, ReputeDAOError::UserBanned);
        
        // Verify imported reputation (simplified for example)
        // In a real implementation, this would validate a signature or other proof
        require!(
            !verification_data.is_empty(),
            ReputeDAOError::InvalidVerificationData
        );
        
        // Add imported reputation (with a cap to prevent abuse)
        let max_import = 1000; // Maximum reputation that can be imported
        let actual_import = imported_score.min(max_import);
        
        ctx.accounts.user_profile.total_reputation += actual_import;
        
        Ok(())
    }

    // Award achievement for reaching milestones
    pub fn award_achievement(
        ctx: Context<AwardAchievement>,
        achievement_id: u8,
        achievement_name: String,
        achievement_description: String,
        threshold: u64,
        bonus_points: u16,
    ) -> Result<()> {
        // Check if DAO is paused
        require!(!ctx.accounts.dao_config.is_paused, ReputeDAOError::DAOPaused);
        
        // Check if user is banned
        require!(!ctx.accounts.user_profile.is_banned, ReputeDAOError::UserBanned);
        
        // Check if user has reached the threshold
        require!(
            ctx.accounts.user_profile.total_reputation >= threshold as i64,
            ReputeDAOError::Unauthorized
        );
        
        // Check if achievement already exists and is earned - reduce stack usage
        let mut already_earned = false;
        for achievement in ctx.accounts.user_profile.achievements.iter() {
            if achievement.id == achievement_id {
                require!(!achievement.is_earned, ReputeDAOError::AchievementAlreadyEarned);
                already_earned = true;
                break;
            }
        }
        
        // Add achievement
        if !already_earned {
            let achievement = Achievement {
                id: achievement_id,
                name: achievement_name,
                description: achievement_description,
                threshold,
                bonus_points,
                is_earned: true,
            };
            
            ctx.accounts.user_profile.achievements.push(achievement);
        }
        
        // Award bonus points
        ctx.accounts.user_profile.total_reputation += bonus_points as i64;
        
        Ok(())
    }

    // Initialize user profile
    pub fn initialize_user_profile(ctx: Context<InitializeUserProfile>) -> Result<()> {
        let user_profile = &mut ctx.accounts.user_profile;
        user_profile.wallet = ctx.accounts.user.key();
        user_profile.total_reputation = 0;
        user_profile.category_scores = Vec::new();
        user_profile.current_streak = 0;
        user_profile.last_activity = Clock::get()?.unix_timestamp;
        user_profile.achievements = Vec::new();
        user_profile.staked_reputation = 0;
        user_profile.daily_points_used = 0;
        user_profile.daily_points_reset = 0;
        user_profile.is_banned = false;
        user_profile.vote_cooldown = 0;
        
        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitializeDAO<'info> {
    #[account(
        init,
        payer = admin,
        space = 8 + DAOConfig::LEN,
        seeds = [b"dao-config"],
        bump
    )]
    pub dao_config: Account<'info, DAOConfig>,
    
    #[account(
        init,
        payer = admin,
        space = 8 + Season::LEN,
        seeds = [b"season", b"000001"],
        bump
    )]
    pub initial_season: Account<'info, Season>,
    
    /// CHECK: This is the token mint
    pub token_mint: UncheckedAccount<'info>,
    
    #[account(mut)]
    pub admin: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(id: u8)]
pub struct AddReputationCategory<'info> {
    #[account(mut)]
    pub dao_config: Account<'info, DAOConfig>,
    
    #[account(
        init,
        payer = admin,
        space = 8 + ReputationCategory::LEN,
        seeds = [b"reputation-category", id.to_string().as_bytes()],
        bump
    )]
    pub category: Account<'info, ReputationCategory>,
    
    #[account(mut)]
    pub admin: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(id: u8)]
pub struct RemoveReputationCategory<'info> {
    pub dao_config: Account<'info, DAOConfig>,
    
    #[account(
        mut,
        seeds = [b"reputation-category", id.to_string().as_bytes()],
        bump
    )]
    pub category: Account<'info, ReputationCategory>,
    
    pub admin: Signer<'info>,
}

#[derive(Accounts)]
#[instruction(points: i16, stake_amount: u64, vote_id: u64, category_id: u8)]
pub struct VoteUser<'info> {
    pub dao_config: Account<'info, DAOConfig>,
    
    #[account(mut)]
    pub voter: Signer<'info>,
    
    #[account(
        mut,
        seeds = [b"user-profile", voter.key().as_ref()],
        bump
    )]
    pub voter_profile: Account<'info, UserProfile>,
    
    #[account(
        mut,
        seeds = [b"user-profile", target.key().as_ref()],
        bump
    )]
    pub target_profile: Account<'info, UserProfile>,
    
    /// CHECK: This is the target user
    pub target: UncheckedAccount<'info>,
    
    #[account(
        seeds = [b"reputation-category", category_id.to_string().as_bytes()],
        bump
    )]
    pub category: Account<'info, ReputationCategory>,
    
    #[account(
        init,
        payer = voter,
        space = 8 + VotingRecord::LEN,
        seeds = [
            b"voting-record",
            voter.key().as_ref(),
            target.key().as_ref(),
            &vote_id.to_le_bytes()
        ],
        bump
    )]
    pub voting_record: Account<'info, VotingRecord>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(vote_id: u64)]
pub struct ClaimReputationRewards<'info> {
    pub dao_config: Account<'info, DAOConfig>,
    
    pub user: Signer<'info>,
    
    #[account(
        mut,
        seeds = [b"user-profile", user.key().as_ref()],
        bump
    )]
    pub user_profile: Account<'info, UserProfile>,
    
    #[account(
        mut,
        seeds = [
            b"voting-record",
            voter.key().as_ref(),
            user.key().as_ref(),
            &vote_id.to_le_bytes()
        ],
        bump
    )]
    pub voting_record: Account<'info, VotingRecord>,
    
    /// CHECK: This is the voter
    pub voter: UncheckedAccount<'info>,
}

#[derive(Accounts)]
#[instruction(new_id: u16)]
pub struct StartNewSeason<'info> {
    #[account(mut)]
    pub dao_config: Account<'info, DAOConfig>,
    
    #[account(mut)]
    pub admin: Signer<'info>,
    
    #[account(
        mut,
        seeds = [b"season", dao_config.current_season_id.to_string().as_bytes()],
        bump
    )]
    pub current_season: Account<'info, Season>,
    
    #[account(
        init,
        payer = admin,
        space = 8 + Season::LEN,
        seeds = [b"season", new_id.to_string().as_bytes()],
        bump
    )]
    pub new_season: Account<'info, Season>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct UpdateUserReputation<'info> {
    pub dao_config: Account<'info, DAOConfig>,
    
    #[account(
        mut,
        seeds = [b"user-profile", wallet.key().as_ref()],
        bump
    )]
    pub user_profile: Account<'info, UserProfile>,
    
    /// CHECK: This is the user wallet
    pub wallet: UncheckedAccount<'info>,
}

#[derive(Accounts)]
pub struct StakeReputation<'info> {
    pub dao_config: Account<'info, DAOConfig>,
    
    pub user: Signer<'info>,
    
    #[account(
        mut,
        seeds = [b"user-profile", user.key().as_ref()],
        bump
    )]
    pub user_profile: Account<'info, UserProfile>,
}

#[derive(Accounts)]
pub struct UpdateDAOConfig<'info> {
    #[account(mut)]
    pub dao_config: Account<'info, DAOConfig>,
    
    pub admin: Signer<'info>,
}

#[derive(Accounts)]
pub struct EmergencyPause<'info> {
    #[account(mut)]
    pub dao_config: Account<'info, DAOConfig>,
    
    pub admin: Signer<'info>,
}

#[derive(Accounts)]
pub struct BanUser<'info> {
    pub dao_config: Account<'info, DAOConfig>,
    
    pub admin: Signer<'info>,
    
    #[account(
        mut,
        seeds = [b"user-profile", wallet.key().as_ref()],
        bump
    )]
    pub user_profile: Account<'info, UserProfile>,
    
    /// CHECK: This is the user wallet
    pub wallet: UncheckedAccount<'info>,
}

#[derive(Accounts)]
pub struct ImportReputation<'info> {
    pub dao_config: Account<'info, DAOConfig>,
    
    pub user: Signer<'info>,
    
    #[account(
        mut,
        seeds = [b"user-profile", user.key().as_ref()],
        bump
    )]
    pub user_profile: Account<'info, UserProfile>,
    
    /// CHECK: This is the external DAO
    pub external_dao: UncheckedAccount<'info>,
}

#[derive(Accounts)]
pub struct AwardAchievement<'info> {
    pub dao_config: Account<'info, DAOConfig>,
    
    #[account(
        mut,
        seeds = [b"user-profile", wallet.key().as_ref()],
        bump
    )]
    pub user_profile: Account<'info, UserProfile>,
    
    /// CHECK: This is the user wallet
    pub wallet: UncheckedAccount<'info>,
}

#[derive(Accounts)]
pub struct InitializeUserProfile<'info> {
    #[account(
        init,
        payer = user,
        space = 8 + UserProfile::LEN,
        seeds = [b"user-profile", user.key().as_ref()],
        bump
    )]
    pub user_profile: Account<'info, UserProfile>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}


#[account]
#[derive(Default)]
pub struct DAOConfig {
    pub admin: Pubkey,
    pub min_stake: u64,
    pub cooldown_period: u32,
    pub decay_rate: u8,
    pub season_duration: u64,
    pub is_paused: bool,
    pub token_mint: Pubkey,
    pub max_daily_points: u16,
    pub streak_bonus_multiplier: u8,
    pub current_season_id: u16,
}

#[account]
#[derive(Default)]
pub struct UserProfile {
    pub wallet: Pubkey,
    pub total_reputation: i64,
    pub category_scores: Vec<CategoryScore>,
    pub current_streak: u16,
    pub last_activity: i64,
    pub achievements: Vec<Achievement>,
    pub staked_reputation: u64,
    pub daily_points_used: u16,
    pub daily_points_reset: i64,
    pub is_banned: bool,
    pub vote_cooldown: i64,
}

#[account]
#[derive(Default)]
pub struct ReputationCategory {
    pub id: u8,
    pub name: String,
    pub base_points: u16,
    pub multiplier: u8,
    pub description: String,
    pub is_active: bool,
}

#[account]
#[derive(Default)]
pub struct VotingRecord {
    pub voter: Pubkey,
    pub target: Pubkey,
    pub category_id: u8,
    pub points: i16,
    pub timestamp: i64,
    pub stake_amount: u64,
    pub vote_id: u64,
    pub is_claimed: bool,
}

#[account]
#[derive(Default)]
pub struct Season {
    pub id: u16,
    pub start_time: i64,
    pub end_time: i64,
    pub is_active: bool,
    pub leaderboard: Vec<LeaderboardEntry>,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Default)]
pub struct CategoryScore {
    pub category_id: u8,
    pub score: i64,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Default)]
pub struct Achievement {
    pub id: u8,
    pub name: String,
    pub description: String,
    pub threshold: u64,
    pub bonus_points: u16,
    pub is_earned: bool,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Default)]
pub struct LeaderboardEntry {
    pub user: Pubkey,
    pub total_score: i64,
    pub rank: u16,
}

impl DAOConfig {
    pub const LEN: usize = 32 + 8 + 4 + 1 + 8 + 1 + 32 + 2 + 1 + 2;
}

impl UserProfile {
    pub const LEN: usize = 32 + 8 + 4 + 500 + 2 + 8 + 4 + 1000 + 8 + 2 + 8 + 1 + 8;
}

impl ReputationCategory {
    pub const LEN: usize = 1 + 4 + 50 + 2 + 1 + 4 + 200 + 1;
}

impl VotingRecord {
    pub const LEN: usize = 32 + 32 + 1 + 2 + 8 + 8 + 8 + 1;
}

impl Season {
    pub const LEN: usize = 2 + 8 + 8 + 1 + 4 + 5000; 
}

#[error_code]
pub enum ReputeDAOError {
    #[msg("User doesn't have enough stake")]
    InsufficientStake,
    
    #[msg("User is in cooldown period")]
    CooldownPeriod,
    
    #[msg("User is not authorized for this action")]
    Unauthorized,
    
    #[msg("Reputation category not found")]
    CategoryNotFound,
    
    #[msg("Season is not active")]
    SeasonNotActive,
    
    #[msg("User already voted for this target in this period")]
    AlreadyVoted,
    
    #[msg("Vote amount is invalid")]
    InvalidVoteAmount,
    
    #[msg("DAO operations are paused")]
    DAOPaused,
    
    #[msg("User is banned from the DAO")]
    UserBanned,
    
    #[msg("Maximum daily points reached")]
    MaxDailyPointsReached,
    
    #[msg("Invalid verification data for reputation import")]
    InvalidVerificationData,
    
    #[msg("Achievement already earned")]
    AchievementAlreadyEarned,
    
    #[msg("No reputation staked to perform this action")]
    ReputationNotStaked,
}
    