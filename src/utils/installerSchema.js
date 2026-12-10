export const installerFields = {
  "complaint": [
  {
    "label": "分公司",
    "field": "branch",
    "type": "String",
    "length": 64,
    "nullable": true
  },
  {
    "label": "镇区",
    "field": "town",
    "type": "String",
    "length": 64,
    "nullable": true
  },
  {
    "label": "工单号",
    "field": "order_no",
    "type": "String",
    "length": 64,
    "nullable": true
  },
  {
    "label": "工单创建时间",
    "field": "order_create_time",
    "type": "Date",
    "length": 20,
    "nullable": true
  },
  {
    "label": "宽带帐号",
    "field": "broadband_acct",
    "type": "String",
    "length": 64,
    "nullable": true
  },
  {
    "label": "地址",
    "field": "std_address",
    "type": "String",
    "length": 512,
    "nullable": true
  },
  {
    "label": "全球通用户等级",
    "field": "global_level",
    "type": "String",
    "length": 32,
    "nullable": true
  },
  {
    "label": "T3环节负责人",
    "field": "t3_owner",
    "type": "String",
    "length": 64,
    "nullable": true
  },
  {
    "label": "首约时间",
    "field": "first_appt_date",
    "type": "Date",
    "length": 20,
    "nullable": true
  },
  {
    "label": "是否存宽非千兆+FTTR目标客户",
    "field": "fttr_flag",
    "type": "String",
    "length": 8,
    "nullable": true
  },
  {
    "label": "主套餐价格",
    "field": "main_pkg_price",
    "type": "BigDecimal",
    "length": 18,
    "nullable": true
  },
  {
    "label": "是否千兆提速目标客户",
    "field": "gigabit_flag",
    "type": "String",
    "length": 8,
    "nullable": true
  },
  {
    "label": "千兆提速方案",
    "field": "gigabit_plan",
    "type": "String",
    "length": 2048,
    "nullable": true
  },
  {
    "label": "是否电视会员目标客户",
    "field": "tv_member_flag",
    "type": "String",
    "length": 8,
    "nullable": true
  },
  {
    "label": "电视会员优惠方案",
    "field": "tv_offer_plan",
    "type": "String",
    "length": 2048,
    "nullable": true
  }
],
  "orders": [
    {
      "label": "派单日期",
      "field": "dispatch_time",
      "type": "Date",
      "length": 20,
      "nullable": true
    },
    {
      "label": "操作类型",
      "field": "operation_type",
      "type": "String",
      "length": 64,
      "nullable": true
    },
    {
      "label": "产品名称",
      "field": "product_name",
      "type": "String",
      "length": 128,
      "nullable": true
    },
    {
      "label": "用户实际速率",
      "field": "actual_speed",
      "type": "String",
      "length": 32,
      "nullable": true
    },
    {
      "label": "当前环节",
      "field": "current_stage",
      "type": "String",
      "length": 64,
      "nullable": true
    },
    {
      "label": "宽带帐号",
      "field": "broadband_account",
      "type": "String",
      "length": 64,
      "nullable": true
    },
    {
      "label": "装维人员/用户班人员",
      "field": "installer_name",
      "type": "String",
      "length": 64,
      "nullable": true
    },
    {
      "label": "工号",
      "field": "installer_staff_id",
      "type": "String",
      "length": 64,
      "nullable": true
    },
    {
      "label": "镇区",
      "field": "town",
      "type": "String",
      "length": 64,
      "nullable": true
    },
    {
      "label": "中心",
      "field": "center",
      "type": "String",
      "length": 64,
      "nullable": true
    },
    {
      "label": "标准地址",
      "field": "standard_address",
      "type": "String",
      "length": 512,
      "nullable": true
    },
    {
      "label": "首约时间",
      "field": "first_appointment_date",
      "type": "Date",
      "length": 20,
      "nullable": true
    },
    {
      "label": "宽带帐号",
      "field": "broadband_account_2",
      "type": "String",
      "length": 64,
      "nullable": true
    },
    {
      "label": "是否存宽非千兆+FTTR目标客户",
      "field": "fttr_target_flag",
      "type": "String",
      "length": 8,
      "nullable": true
    },
    {
      "label": "主套餐价格",
      "field": "main_package_price",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "是否千兆提速目标客户",
      "field": "gigabit_target_flag",
      "type": "String",
      "length": 8,
      "nullable": true
    },
    {
      "label": "千兆提速方案",
      "field": "gigabit_upgrade_plan",
      "type": "String",
      "length": 2048,
      "nullable": true
    },
    {
      "label": "是否电视会员目标客户",
      "field": "tv_member_target_flag",
      "type": "String",
      "length": 8,
      "nullable": true
    },
    {
      "label": "电视会员优惠方案",
      "field": "tv_member_offer_plan",
      "type": "String",
      "length": 2048,
      "nullable": true
    }
  ],
  "salary": [
    {
      "label": "工号",
      "field": "staff_id",
      "type": "String",
      "length": 64,
      "nullable": false
    },
    {
      "label": "姓名",
      "field": "staff_name",
      "type": "String",
      "length": 64,
      "nullable": true
    },
    {
      "label": "分公司",
      "field": "branch",
      "type": "String",
      "length": 64,
      "nullable": true
    },
    {
      "label": "网格",
      "field": "grid",
      "type": "String",
      "length": 64,
      "nullable": true
    },
    {
      "label": "岗位",
      "field": "position",
      "type": "String",
      "length": 64,
      "nullable": true
    },
    {
      "label": "破零包结算额",
      "field": "zero_break_package",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "新人攻坚包结算额",
      "field": "new_staff_package",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "转化率攻坚包结算额",
      "field": "conversion_package",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "放号攻坚包包结算额",
      "field": "number_package",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "产能激励包结算额",
      "field": "capacity_incentive",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "业务提成",
      "field": "commission",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "中秋国庆双节激励",
      "field": "festival_incentive",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "片长岗位津贴",
      "field": "area_lead_allowance",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "市场主管激励包",
      "field": "marketing_supervisor_incentive",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "宽带扣罚或其他补扣",
      "field": "broadband_adjustment",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "其他补发、补扣",
      "field": "other_adjustment",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "历史月份补发/补扣",
      "field": "history_adjustment",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "薪酬月前3个月补发/补扣",
      "field": "month_minus_3_adjustment",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "薪酬月前2个月补发/补扣",
      "field": "month_minus_2_adjustment",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "薪酬月前1个月补发/补扣",
      "field": "month_minus_1_adjustment",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "当月合计",
      "field": "month_total",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "当月发放",
      "field": "month_paid",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "残障金",
      "field": "disability_fund",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "当月成本合计",
      "field": "month_cost_total",
      "type": "BigDecimal",
      "length": 18,
      "nullable": true
    },
    {
      "label": "月份",
      "field": "salary_month",
      "type": "String",
      "length": 7,
      "nullable": false
    }
  ]
}
