/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/repute_dao.json`.
 */
export type ReputeDao = {
  "address": "Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS",
  "metadata": {
    "name": "reputeDao",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Advanced reputation management system for DAOs"
  },
  "instructions": [
    {
      "name": "addReputationCategory",
      "discriminator": [
        191,
        89,
        125,
        49,
        160,
        98,
        127,
        25
      ],
      "accounts": [
        {
          "name": "daoConfig",
          "writable": true
        },
        {
          "name": "category",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  112,
                  117,
                  116,
                  97,
                  116,
                  105,
                  111,
                  110,
                  45,
                  99,
                  97,
                  116,
                  101,
                  103,
                  111,
                  114,
                  121
                ]
              },
              {
                "kind": "arg",
                "path": "id"
              }
            ]
          }
        },
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "id",
          "type": "u8"
        },
        {
          "name": "name",
          "type": "string"
        },
        {
          "name": "basePoints",
          "type": "u16"
        },
        {
          "name": "multiplier",
          "type": "u8"
        },
        {
          "name": "description",
          "type": "string"
        }
      ]
    },
    {
      "name": "awardAchievement",
      "discriminator": [
        75,
        47,
        156,
        253,
        124,
        231,
        84,
        12
      ],
      "accounts": [
        {
          "name": "daoConfig"
        },
        {
          "name": "userProfile",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  45,
                  112,
                  114,
                  111,
                  102,
                  105,
                  108,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "wallet"
              }
            ]
          }
        },
        {
          "name": "wallet"
        }
      ],
      "args": [
        {
          "name": "achievementId",
          "type": "u8"
        },
        {
          "name": "achievementName",
          "type": "string"
        },
        {
          "name": "achievementDescription",
          "type": "string"
        },
        {
          "name": "threshold",
          "type": "u64"
        },
        {
          "name": "bonusPoints",
          "type": "u16"
        }
      ]
    },
    {
      "name": "banUser",
      "discriminator": [
        70,
        162,
        28,
        159,
        7,
        74,
        189,
        144
      ],
      "accounts": [
        {
          "name": "daoConfig"
        },
        {
          "name": "admin",
          "signer": true
        },
        {
          "name": "userProfile",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  45,
                  112,
                  114,
                  111,
                  102,
                  105,
                  108,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "wallet"
              }
            ]
          }
        },
        {
          "name": "wallet"
        }
      ],
      "args": [
        {
          "name": "banState",
          "type": "bool"
        }
      ]
    },
    {
      "name": "claimReputationRewards",
      "discriminator": [
        176,
        81,
        180,
        142,
        230,
        72,
        155,
        116
      ],
      "accounts": [
        {
          "name": "daoConfig"
        },
        {
          "name": "user",
          "signer": true
        },
        {
          "name": "userProfile",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  45,
                  112,
                  114,
                  111,
                  102,
                  105,
                  108,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "user"
              }
            ]
          }
        },
        {
          "name": "votingRecord",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  111,
                  116,
                  105,
                  110,
                  103,
                  45,
                  114,
                  101,
                  99,
                  111,
                  114,
                  100
                ]
              },
              {
                "kind": "account",
                "path": "voter"
              },
              {
                "kind": "account",
                "path": "user"
              },
              {
                "kind": "arg",
                "path": "voteId"
              }
            ]
          }
        },
        {
          "name": "voter"
        }
      ],
      "args": [
        {
          "name": "voteId",
          "type": "u64"
        }
      ]
    },
    {
      "name": "emergencyPause",
      "discriminator": [
        21,
        143,
        27,
        142,
        200,
        181,
        210,
        255
      ],
      "accounts": [
        {
          "name": "daoConfig",
          "writable": true
        },
        {
          "name": "admin",
          "signer": true
        }
      ],
      "args": [
        {
          "name": "pauseState",
          "type": "bool"
        }
      ]
    },
    {
      "name": "importReputation",
      "discriminator": [
        94,
        52,
        135,
        156,
        86,
        253,
        136,
        139
      ],
      "accounts": [
        {
          "name": "daoConfig"
        },
        {
          "name": "user",
          "signer": true
        },
        {
          "name": "userProfile",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  45,
                  112,
                  114,
                  111,
                  102,
                  105,
                  108,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "user"
              }
            ]
          }
        },
        {
          "name": "externalDao"
        }
      ],
      "args": [
        {
          "name": "verificationData",
          "type": "string"
        },
        {
          "name": "importedScore",
          "type": "i64"
        }
      ]
    },
    {
      "name": "initializeDao",
      "discriminator": [
        128,
        226,
        96,
        90,
        39,
        56,
        24,
        196
      ],
      "accounts": [
        {
          "name": "daoConfig",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  100,
                  97,
                  111,
                  45,
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "initialSeason",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  101,
                  97,
                  115,
                  111,
                  110
                ]
              },
              {
                "kind": "const",
                "value": [
                  48,
                  48,
                  48,
                  48,
                  48,
                  49
                ]
              }
            ]
          }
        },
        {
          "name": "tokenMint"
        },
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "minStake",
          "type": "u64"
        },
        {
          "name": "cooldownPeriod",
          "type": "u32"
        },
        {
          "name": "decayRate",
          "type": "u8"
        },
        {
          "name": "seasonDuration",
          "type": "u64"
        },
        {
          "name": "maxDailyPoints",
          "type": "u16"
        },
        {
          "name": "streakBonusMultiplier",
          "type": "u8"
        }
      ]
    },
    {
      "name": "initializeUserProfile",
      "discriminator": [
        192,
        144,
        204,
        140,
        113,
        25,
        59,
        102
      ],
      "accounts": [
        {
          "name": "userProfile",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  45,
                  112,
                  114,
                  111,
                  102,
                  105,
                  108,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "user"
              }
            ]
          }
        },
        {
          "name": "user",
          "writable": true,
          "signer": true
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "removeReputationCategory",
      "discriminator": [
        131,
        232,
        222,
        21,
        250,
        21,
        145,
        56
      ],
      "accounts": [
        {
          "name": "daoConfig"
        },
        {
          "name": "category",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  112,
                  117,
                  116,
                  97,
                  116,
                  105,
                  111,
                  110,
                  45,
                  99,
                  97,
                  116,
                  101,
                  103,
                  111,
                  114,
                  121
                ]
              },
              {
                "kind": "arg",
                "path": "id"
              }
            ]
          }
        },
        {
          "name": "admin",
          "signer": true
        }
      ],
      "args": []
    },
    {
      "name": "stakeReputation",
      "discriminator": [
        104,
        250,
        157,
        87,
        16,
        190,
        180,
        238
      ],
      "accounts": [
        {
          "name": "daoConfig"
        },
        {
          "name": "user",
          "signer": true
        },
        {
          "name": "userProfile",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  45,
                  112,
                  114,
                  111,
                  102,
                  105,
                  108,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "user"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "startNewSeason",
      "discriminator": [
        201,
        136,
        57,
        129,
        165,
        35,
        39,
        172
      ],
      "accounts": [
        {
          "name": "daoConfig",
          "writable": true
        },
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "currentSeason",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  101,
                  97,
                  115,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "dao_config.current_season_id",
                "account": "daoConfig"
              }
            ]
          }
        },
        {
          "name": "newSeason",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  101,
                  97,
                  115,
                  111,
                  110
                ]
              },
              {
                "kind": "arg",
                "path": "newId"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "newId",
          "type": "u16"
        },
        {
          "name": "leaderboard",
          "type": {
            "vec": {
              "defined": {
                "name": "leaderboardEntry"
              }
            }
          }
        }
      ]
    },
    {
      "name": "updateDaoConfig",
      "discriminator": [
        23,
        231,
        45,
        34,
        236,
        138,
        109,
        102
      ],
      "accounts": [
        {
          "name": "daoConfig",
          "writable": true
        },
        {
          "name": "admin",
          "signer": true
        }
      ],
      "args": [
        {
          "name": "minStake",
          "type": "u64"
        },
        {
          "name": "cooldownPeriod",
          "type": "u32"
        },
        {
          "name": "decayRate",
          "type": "u8"
        },
        {
          "name": "seasonDuration",
          "type": "u64"
        },
        {
          "name": "maxDailyPoints",
          "type": "u16"
        },
        {
          "name": "streakBonusMultiplier",
          "type": "u8"
        }
      ]
    },
    {
      "name": "updateUserReputation",
      "discriminator": [
        35,
        143,
        129,
        221,
        237,
        16,
        179,
        56
      ],
      "accounts": [
        {
          "name": "daoConfig"
        },
        {
          "name": "userProfile",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  45,
                  112,
                  114,
                  111,
                  102,
                  105,
                  108,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "wallet"
              }
            ]
          }
        },
        {
          "name": "wallet"
        }
      ],
      "args": []
    },
    {
      "name": "voteUser",
      "discriminator": [
        238,
        145,
        177,
        48,
        206,
        221,
        23,
        117
      ],
      "accounts": [
        {
          "name": "daoConfig"
        },
        {
          "name": "voter",
          "writable": true,
          "signer": true
        },
        {
          "name": "voterProfile",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  45,
                  112,
                  114,
                  111,
                  102,
                  105,
                  108,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "voter"
              }
            ]
          }
        },
        {
          "name": "targetProfile",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  117,
                  115,
                  101,
                  114,
                  45,
                  112,
                  114,
                  111,
                  102,
                  105,
                  108,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "target"
              }
            ]
          }
        },
        {
          "name": "target"
        },
        {
          "name": "category",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  112,
                  117,
                  116,
                  97,
                  116,
                  105,
                  111,
                  110,
                  45,
                  99,
                  97,
                  116,
                  101,
                  103,
                  111,
                  114,
                  121
                ]
              },
              {
                "kind": "arg",
                "path": "categoryId"
              }
            ]
          }
        },
        {
          "name": "votingRecord",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  111,
                  116,
                  105,
                  110,
                  103,
                  45,
                  114,
                  101,
                  99,
                  111,
                  114,
                  100
                ]
              },
              {
                "kind": "account",
                "path": "voter"
              },
              {
                "kind": "account",
                "path": "target"
              },
              {
                "kind": "arg",
                "path": "voteId"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "points",
          "type": "i16"
        },
        {
          "name": "stakeAmount",
          "type": "u64"
        },
        {
          "name": "voteId",
          "type": "u64"
        },
        {
          "name": "categoryId",
          "type": "u8"
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "daoConfig",
      "discriminator": [
        213,
        84,
        208,
        52,
        106,
        144,
        215,
        198
      ]
    },
    {
      "name": "reputationCategory",
      "discriminator": [
        193,
        143,
        232,
        17,
        84,
        181,
        177,
        251
      ]
    },
    {
      "name": "season",
      "discriminator": [
        76,
        67,
        93,
        156,
        180,
        157,
        248,
        47
      ]
    },
    {
      "name": "userProfile",
      "discriminator": [
        32,
        37,
        119,
        205,
        179,
        180,
        13,
        194
      ]
    },
    {
      "name": "votingRecord",
      "discriminator": [
        77,
        198,
        181,
        220,
        227,
        129,
        26,
        198
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "insufficientStake",
      "msg": "User doesn't have enough stake"
    },
    {
      "code": 6001,
      "name": "cooldownPeriod",
      "msg": "User is in cooldown period"
    },
    {
      "code": 6002,
      "name": "unauthorized",
      "msg": "User is not authorized for this action"
    },
    {
      "code": 6003,
      "name": "categoryNotFound",
      "msg": "Reputation category not found"
    },
    {
      "code": 6004,
      "name": "seasonNotActive",
      "msg": "Season is not active"
    },
    {
      "code": 6005,
      "name": "alreadyVoted",
      "msg": "User already voted for this target in this period"
    },
    {
      "code": 6006,
      "name": "invalidVoteAmount",
      "msg": "Vote amount is invalid"
    },
    {
      "code": 6007,
      "name": "daoPaused",
      "msg": "DAO operations are paused"
    },
    {
      "code": 6008,
      "name": "userBanned",
      "msg": "User is banned from the DAO"
    },
    {
      "code": 6009,
      "name": "maxDailyPointsReached",
      "msg": "Maximum daily points reached"
    },
    {
      "code": 6010,
      "name": "invalidVerificationData",
      "msg": "Invalid verification data for reputation import"
    },
    {
      "code": 6011,
      "name": "achievementAlreadyEarned",
      "msg": "Achievement already earned"
    },
    {
      "code": 6012,
      "name": "reputationNotStaked",
      "msg": "No reputation staked to perform this action"
    }
  ],
  "types": [
    {
      "name": "achievement",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "id",
            "type": "u8"
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "description",
            "type": "string"
          },
          {
            "name": "threshold",
            "type": "u64"
          },
          {
            "name": "bonusPoints",
            "type": "u16"
          },
          {
            "name": "isEarned",
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "categoryScore",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "categoryId",
            "type": "u8"
          },
          {
            "name": "score",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "daoConfig",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "admin",
            "type": "pubkey"
          },
          {
            "name": "minStake",
            "type": "u64"
          },
          {
            "name": "cooldownPeriod",
            "type": "u32"
          },
          {
            "name": "decayRate",
            "type": "u8"
          },
          {
            "name": "seasonDuration",
            "type": "u64"
          },
          {
            "name": "isPaused",
            "type": "bool"
          },
          {
            "name": "tokenMint",
            "type": "pubkey"
          },
          {
            "name": "maxDailyPoints",
            "type": "u16"
          },
          {
            "name": "streakBonusMultiplier",
            "type": "u8"
          },
          {
            "name": "currentSeasonId",
            "type": "u16"
          }
        ]
      }
    },
    {
      "name": "leaderboardEntry",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "user",
            "type": "pubkey"
          },
          {
            "name": "totalScore",
            "type": "i64"
          },
          {
            "name": "rank",
            "type": "u16"
          }
        ]
      }
    },
    {
      "name": "reputationCategory",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "id",
            "type": "u8"
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "basePoints",
            "type": "u16"
          },
          {
            "name": "multiplier",
            "type": "u8"
          },
          {
            "name": "description",
            "type": "string"
          },
          {
            "name": "isActive",
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "season",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "id",
            "type": "u16"
          },
          {
            "name": "startTime",
            "type": "i64"
          },
          {
            "name": "endTime",
            "type": "i64"
          },
          {
            "name": "isActive",
            "type": "bool"
          },
          {
            "name": "leaderboard",
            "type": {
              "vec": {
                "defined": {
                  "name": "leaderboardEntry"
                }
              }
            }
          }
        ]
      }
    },
    {
      "name": "userProfile",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "wallet",
            "type": "pubkey"
          },
          {
            "name": "totalReputation",
            "type": "i64"
          },
          {
            "name": "categoryScores",
            "type": {
              "vec": {
                "defined": {
                  "name": "categoryScore"
                }
              }
            }
          },
          {
            "name": "currentStreak",
            "type": "u16"
          },
          {
            "name": "lastActivity",
            "type": "i64"
          },
          {
            "name": "achievements",
            "type": {
              "vec": {
                "defined": {
                  "name": "achievement"
                }
              }
            }
          },
          {
            "name": "stakedReputation",
            "type": "u64"
          },
          {
            "name": "dailyPointsUsed",
            "type": "u16"
          },
          {
            "name": "dailyPointsReset",
            "type": "i64"
          },
          {
            "name": "isBanned",
            "type": "bool"
          },
          {
            "name": "voteCooldown",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "votingRecord",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "voter",
            "type": "pubkey"
          },
          {
            "name": "target",
            "type": "pubkey"
          },
          {
            "name": "categoryId",
            "type": "u8"
          },
          {
            "name": "points",
            "type": "i16"
          },
          {
            "name": "timestamp",
            "type": "i64"
          },
          {
            "name": "stakeAmount",
            "type": "u64"
          },
          {
            "name": "voteId",
            "type": "u64"
          },
          {
            "name": "isClaimed",
            "type": "bool"
          }
        ]
      }
    }
  ]
};
