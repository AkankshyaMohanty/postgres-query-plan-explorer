export const examples = [
  {
    id: "io-heavy",
    name: "I/O-heavy index scan",
    description: "Large post-index filtering, disk reads, and row-estimation mismatch.",
    plan: [
      {
        Plan: {
          "Node Type": "Aggregate",
          "Total Cost": 194907.93,
          "Plan Rows": 1,
          "Actual Total Time": 92145.969,
          "Actual Rows": 1,
          "Actual Loops": 1,
          "Shared Hit Blocks": 147827,
          "Shared Read Blocks": 252975,
          Plans: [
            {
              "Node Type": "Index Scan",
              "Relation Name": "googledocs_tbl",
              "Index Name": "ix_googledocs_tbl_tbl_archives_usid_userid",
              "Total Cost": 194906.22,
              "Plan Rows": 339,
              "Actual Total Time": 92133.922,
              "Actual Rows": 82619,
              "Actual Loops": 1,
              "Rows Removed by Filter": 626285,
              "Shared Hit Blocks": 147827,
              "Shared Read Blocks": 252975,
              "I/O Read Time": 91335.698,
              "Index Cond": "((userid = 3924042650350279655) AND (retentionstatus = 0))",
              Filter: "((addons IS NULL) AND (gdid = docfileref) AND (updated < '2026-05-20'))"
            }
          ]
        },
        "Planning Time": 2.4,
        "Execution Time": 92146.411
      }
    ]
  },
  {
    id: "seq",
    name: "Large sequential scan",
    description: "Full table scan with selective filtering.",
    plan: [
      {
        Plan: {
          "Node Type": "Seq Scan",
          "Relation Name": "audit_events",
          "Total Cost": 84500,
          "Plan Rows": 25000,
          "Actual Total Time": 12750.4,
          "Actual Rows": 3200,
          "Actual Loops": 1,
          "Rows Removed by Filter": 2120000,
          "Shared Hit Blocks": 12500,
          "Shared Read Blocks": 78500,
          "I/O Read Time": 9100.2,
          Filter: "(tenant_id = 42 AND created_at >= '2026-08-01')"
        },
        "Planning Time": 0.8,
        "Execution Time": 12770.3
      }
    ]
  },
  {
    id: "healthy",
    name: "Healthy indexed lookup",
    description: "Small selective index scan with a good estimate.",
    plan: [
      {
        Plan: {
          "Node Type": "Index Scan",
          "Relation Name": "users",
          "Index Name": "users_email_idx",
          "Total Cost": 8.44,
          "Plan Rows": 1,
          "Actual Total Time": 0.06,
          "Actual Rows": 1,
          "Actual Loops": 1,
          "Shared Hit Blocks": 4,
          "Shared Read Blocks": 0,
          "Index Cond": "(email = 'user@example.com')"
        },
        "Planning Time": 0.2,
        "Execution Time": 0.11
      }
    ]
  }
];

export const starterPlan = JSON.stringify(examples[0].plan, null, 2);
