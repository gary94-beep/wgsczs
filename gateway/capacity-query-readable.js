function capacityQuery(o, a, c, s, f) {
    if (f === void 0) {
      var N = s || (a && Params.funCode === "wgsc_fetchChangeAlerts" ? ["mon", "last_mon"] : a && Params.funCode === "wgsc_searchCapacity" ? ["mon", "last_mon", "day"] : a && ["wgsc_fetchAlerts", "wgsc_fetchChannelOptions"].indexOf(Params.funCode) >= 0 ? [Params.period === "day" ? "day" : "mon"] : ["mon", "week", "last_mon", "day"]), l = N.filter(function(n) {
        return n !== "day";
      }), u = [];
      return l.length && o.statDate && u.push(capacityQuery(o, a, c, l, false)), N.indexOf("day") >= 0 && o.dailyStatDate && u.push(capacityQuery(o, a, c, [], true)), u.length ? u.join(" UNION ALL ") : emptyCapacityQuery();
    }
    c.cutoff = o.statDate, c.dailyCutoff = o.dailyStamp;
    var A = " WHERE " + (f ? "(" + dailyStamp("c.stat_date") + ")=#{dailyCutoff}" : "c.stat_date=#{cutoff}") + scope("c.branch_company", "c.grid_name", c);
    a && (A += selectedGridClause(c, o, "c")), f || (A += " AND c.prod_period_type IN (" + s.map(function(n) {
      return "'" + n + "'";
    }).join(",") + ")");
    var t = text(Params.channelType), r = ["三星+渠道", "直销队伍", "末梢渠道", "营业厅"];
    if (t === "3星+渠道" && (t = "三星+渠道"), t === "全部类型" && (t = ""), t && r.indexOf(t) < 0) throw new Error("生产类型无效");
    a && t && (r = [t]), a && Params.funCode === "wgsc_searchCapacity" && Params.kind === "people" && (r = r.filter(function(n) {
      return n === "直销队伍";
    })), a && Params.funCode === "wgsc_searchCapacity" && Params.kind === "channels" && (r = r.filter(function(n) {
      return n !== "直销队伍";
    })), a && Params.funCode === "wgsc_searchCapacity" && Params.kind === "channels" && !t && (r = r.filter(function(n) {
      return n !== "营业厅";
    }));
    var E = a && Params.productId ? [product(Params.productId)] : products;
    a && Params.productId && (A += " AND c.product_name IN (" + capacityProductNames(E[0]) + ")");
    for (var I = E.map(function(n) {
      return "SELECT '" + n.productId + "' AS productId,'" + n.productName + "' AS productName";
    }).join(" UNION ALL "), L = (f ? ["day"] : s).map(function(n) {
      return "SELECT '" + n + "' AS period";
    }).join(" UNION ALL "), S = [], i = 0; i < r.length; i++) {
      var p = r[i], e = p === "三星+渠道" || p === "营业厅", d = p === "末梢渠道", D = f ? e ? tables.channelDay : tables.staffDay : e ? tables.channel : tables.staffCapacity, y = e ? tables.channelInfo : d ? tables.terminal : tables.staff, h = e ? "chn_code" : "staff_no", _ = e ? "channel_code" : "staff_no", m = " WHERE 1=1" + scope("d.branch", "d.grid", c);
      a && (m += selectedGridClause(c, o, "d")), e ? m += p === "营业厅" ? " AND d.star_level='营业厅'" : " AND d.star_level='三星+'" : m += " AND NOT EXISTS (SELECT 1 FROM " + (d ? tables.staff : tables.terminal) + " conflict WHERE conflict.staff_no=d.staff_no)";
      var O = e ? "d.chn_code" : d ? "JSON_ARRAY(d.agent,d.chn_name)" : "d.staff_no";
      if (a && Params.funCode === "wgsc_searchCapacity") {
        if (c.searchQuery = text(Params.query).toLowerCase(), !c.searchQuery || c.searchQuery.length > 100 || ["people", "channels"].indexOf(Params.kind) < 0) throw new Error("查询参数无效");
        var P = e || d ? "d.chn_name" : "d.staff_name";
        m += " AND LOCATE(#{searchQuery},LOWER(CONCAT(COALESCE(" + P + ",''),' ',COALESCE(" + O + ",''))))>0";
      }
      var source=sourceClock(o,e?'channel':'staff'), bind=(f?'daily':'month')+(e?'Channel':'Staff');
      c[bind]=f?source.dailyStamp:source.statDate;
      var b = "c." + _ + "=d." + h + " AND c.branch_company=d.branch AND c.grid_name=d.grid", v = A.replace(/#\{(?:dailyCutoff|cutoff)\}/g,'#{'+bind+'}');
      Params.funCode === "wgsc_searchCapacity" && (v += " AND EXISTS (SELECT 1 FROM " + latestDimension(y, h) + " d" + m + " AND " + b + ")");
      var T = "SELECT c.branch_company,c.grid_name,c." + _ + " AS identity,c.product_name," + (f ? "'day'" : "c.prod_period_type") + " AS period,SUM(c.capacity) AS production,SUM(CASE WHEN c.capacity IS NULL OR c.capacity<0 THEN 1 ELSE 0 END) AS invalidCount,MIN(c.channel_name) AS channel FROM " + D + " c" + v + " GROUP BY c.branch_company,c.grid_name,c." + _ + ",c.product_name" + (f ? "" : ",c.prod_period_type"), C = "d.branch AS branchId,CONCAT(d.branch,'::',d.grid) AS gridId,p.productName,v.period,'" + p + "' AS channelType,SUM(COALESCE(m.production,0)) AS production,SUM(COALESCE(m.invalidCount,0)) AS invalidCount,";
      a ? C += (e || d ? "''" : "MAX(d.staff_no)") + " AS staffId," + (e || d ? "''" : "MAX(d.staff_name)") + " AS staffName," + (e || d ? "''" : "MAX(d.team_type)") + " AS staffRole," + (e || d ? "MAX(d.chn_name)" : "COALESCE(MIN(m.channel),'')") + " AS channel," + (e ? "MAX(d.chn_code)" : "''") + " AS channelCode," + (e ? "MAX(d.star)" : "''") + " AS star," + (d ? "MAX(d.chn_name)" : "''") + " AS microChannelName," + (d ? "MAX(d.agent)" : "''") + " AS serviceProvider," + (e ? "NULL" : "COUNT(DISTINCT d.staff_no)") + " AS staffCount" : C += "'' AS staffId,'' AS staffName,'' AS staffRole,'' AS channel,'' AS channelCode,'' AS star,'' AS microChannelName,'' AS serviceProvider,NULL AS staffCount";
      var R = "(m.product_name=p.productName OR m.product_name=p.productId OR (p.productId='homeBroadband' AND m.product_name='手宽归档') OR (p.productId='plan119' AND m.product_name IN ('129+高套','119+套餐')))";
      if(!(f?source.dailyStatDate:source.statDate))C=C.replace('SUM(COALESCE(m.production,0)) AS production','NULL AS production');
      S.push("SELECT " + C + " FROM " + latestDimension(y, h) + " d CROSS JOIN (" + I + ") p CROSS JOIN (" + L + ") v LEFT JOIN (" + T + ") m ON m.identity=d." + h + " AND m.branch_company=d.branch AND m.grid_name=d.grid AND m.period=v.period AND " + R + m + " GROUP BY d.branch,d.grid,p.productName,v.period" + (a ? "," + O : ""));
    }
    return S.length ? S.join(" UNION ALL ") : emptyCapacityQuery();
  }
