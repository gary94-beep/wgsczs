function teamMetadata() {
    var r = metadata(true), a = ["南部分公司", "北部分公司", "城区分公司", "高新分公司", "东部分公司"], y = ["小榄", "火炬开发区", "古镇", "坦洲", "东区", "东升", "石岐区", "三乡", "沙溪", "横栏", "东凤", "西区", "黄圃", "港口", "南头", "三角", "大涌", "南朗", "民众", "板芙", "南区", "阜沙", "五桂山", "神湾", "翠亨新区"];
    return r.organization.branches = r.organization.branches.filter(function(p) {
      return a.indexOf(p.branchId) >= 0;
    }), r.organization.grids = r.organization.grids.filter(function(p) {
      return a.indexOf(p.branchId) >= 0 && y.indexOf(p.gridName) >= 0;
    }), r;
  }

function teamControl() {
    var r = teamMetadata(), a = { productId: Params.productId || "newNumbers", branchId: text(Params.branchId), gridId: text(Params.gridId), threshold: Params.threshold, declineRate: Params.declineRate, declineValue: Params.declineValue, team: text(Params.team), role: text(Params.role), filter: Params.filter || "all", query: Params.query, managerCode: text(Params.managerCode), relation: text(Params.relation), page: Params.page, pageSize: Params.pageSize };
    if (a.metricMode = text(Params.exportMode) === "1" ? "both" : text(Params.metricMode) || "both", ["low", "change", "both"].indexOf(a.metricMode) < 0) throw new Error("统计类型无效");
    if (product(a.productId), createTeamControlEngine().criteria(a), a.team && ["own", "people", "halls", "stars", "tail"].indexOf(a.team) < 0) throw new Error("队伍类型无效");
    if (a.branchId && !r.organization.branches.some(function(t2) {
      return t2.branchId === a.branchId;
    })) throw new Error("无权查看该分公司");
    if (a.gridId && !r.organization.grids.some(function(t2) {
      return t2.gridId === a.gridId && (!a.branchId || t2.branchId === a.branchId);
    })) throw new Error("无权查看该网格");
    var y = {}, p = {}, g = [], M = { staff: {}, channel: {} }, R = { staff: {}, channel: {} }, j = {}, e, Z;
    r.organization.grids.forEach(function(t2) {
      p[t2.gridId] = true, (!a.branchId || t2.branchId === a.branchId) && (!a.gridId || t2.gridId === a.gridId) && (y[t2.gridId] = true);
    });
    function F(t2, o) {
      return y[gridId(t2, o)] === true;
    }
    function T(t2, o) {
      return p[gridId(t2, o)] === true;
    }
    function C(t2, o) {
      var n = {}, c = "SELECT d.* FROM " + latestDimension(t2, o) + " d WHERE 1=1" + scope("d.branch", "d.grid", n);
      return pagedSql(c, n, o).filter(function(m) {
        return F(m.branch, m.grid);
      });
    }
    function J(t2,sourceDate,totalsOnly) {
      sourceDate=sourceDate===undefined?r.sourceDates[t2]:sourceDate;
      if (sourceDate) {
        var o = t2 === "staff" ? "staff_no" : "channel_code", n = { cutoff: sourceDate }, c = "SELECT branch_company,grid_name," + o + " AS code,SUM(CASE WHEN prod_period_type='mon' THEN capacity ELSE 0 END) AS month_capacity,SUM(CASE WHEN prod_period_type='last_mon' THEN capacity ELSE 0 END) AS previous_capacity,SUM(CASE WHEN capacity IS NULL OR capacity<0 THEN 1 ELSE 0 END) AS invalid_count FROM " + (t2 === "staff" ? tables.staffCapacity : tables.channel) + " WHERE stat_date=#{cutoff} AND prod_period_type " + (a.metricMode === "low" ? "='mon'" : "IN ('mon','last_mon')") + " AND product_name IN (" + capacityProductNames(product(a.productId)) + ")" + scope("branch_company", "grid_name", n);
        a.branchId && !E && (n.selectedBranch = a.branchId, c += " AND branch_company=#{selectedBranch}"), a.gridId && !E && (n.selectedGrid = a.gridId.split("::").slice(1).join("::"), c += " AND grid_name=#{selectedGrid}");
        for (var m = pagedSql(c + " GROUP BY branch_company,grid_name," + o, n, "branch_company,grid_name,code"), l = 0; l < m.length; l++) {
          var i = m[l];
          if ((E ? T : F)(i.branch_company, i.grid_name)) {
            if (Number(i.invalid_count) > 0) throw new Error("产能包含空值或负数，请修正源数据");
            if(totalsOnly){var total=R[t2][text(i.code)]||(R[t2][text(i.code)]={month:0,previous:0});total.month+=num(i.month_capacity);total.previous+=num(i.previous_capacity);continue;}
            var w = JSON.stringify([i.branch_company, i.grid_name, text(i.code)]), K = M[t2][w] || (M[t2][w] = { month: 0, previous: 0 }), Q = R[t2][text(i.code)] || (R[t2][text(i.code)] = { month: 0, previous: 0 });
            K.month += num(i.month_capacity), K.previous += num(i.previous_capacity), Q.month += num(i.month_capacity), Q.previous += num(i.previous_capacity), j[t2 + ":" + text(i.code)] = { branch: i.branch_company, grid: i.grid_name };
          }
        }
      }
    }
    var E = !a.team || a.team === "own";
    (!a.team || a.team === "own" || a.team === "people" || a.team === "tail") && J("staff"), (!a.team || a.team === "own" || a.team === "halls" || a.team === "stars") && J("channel");
    function I(t2, o, n, c, m, l) {
      var i = M[l][JSON.stringify([c, m, text(t2)])] || { month: 0, previous: 0 }, w = product(a.productId);
      return { key: l + ":" + t2, code: text(t2), name: text(o) || text(t2), role: text(n), branchId: c, gridId: gridId(c, m),statDate:r.sourceDates[l], values: [{ productId: a.productId, productName: w.productName, unit: w.unit, month: r.sourceDates[l]?i.month:null, previous: r.sourceDates[l]?i.previous:null }] };
    }
    var O = !a.team || a.team === "people" || a.team === "tail" ? C(tables.staff, "staff_no") : [], x = !a.team || a.team === "people" || a.team === "tail" ? C(tables.terminal, "staff_no") : [], S = {};
    for (e = 0; e < O.length; e++) S[text(O[e].staff_no)] = true;
    for (e = 0; e < x.length; e++) S[text(x[e].staff_no)] && (S[text(x[e].staff_no)] = 2);
    if (!a.team || a.team === "people") for (e = 0; e < O.length; e++) {
      var b = O[e];
      S[text(b.staff_no)] !== 2 && g.push(I(b.staff_no, b.staff_name, b.team_type, b.branch, b.grid, "staff"));
    }
    if (!a.team || a.team === "tail") {
      var U = {};
      for (e = 0; e < x.length; e++) {
        var d = x[e];
        if (!S[text(d.staff_no)]) {
          var H = JSON.stringify([d.branch, d.grid, text(d.agent), text(d.chn_name)]), u = U[H], z = I(d.staff_no, d.chn_name, "末梢渠道", d.branch, d.grid, "staff");
          u || (u = U[H] = z, u.key = "tail:" + H, u.code = "tail:" + JSON.stringify([text(d.agent), text(d.chn_name)]), u.values[0].month = u.statDate?0:null, u.values[0].previous = u.statDate?0:null, g.push(u), z = I(d.staff_no, d.chn_name, "末梢渠道", d.branch, d.grid, "staff")); if(u.statDate){u.values[0].month += z.values[0].month;u.values[0].previous += z.values[0].previous;}
        }
      }
    }
    var B = !a.team || E || a.team === "stars" || a.team === "halls" ? C(tables.channelInfo, "chn_code") : [], G = {};
    for (e = 0; e < B.length; e++) {
      var s = B[e];
      G[text(s.chn_code)] = { branch: s.branch, grid: s.grid }, (!a.team || a.team === "halls") && s.star_level === "营业厅" && g.push(I(s.chn_code, s.chn_name, "营业厅", s.branch, s.grid, "channel")), (!a.team || a.team === "stars") && s.star_level === "三星+" && g.push(I(s.chn_code, s.chn_name, "三星+渠道", s.branch, s.grid, "channel"));
    }
    if (E) {
      var ownClock=alignedClock(r,true);
      if(r.sourceDates.staff!==r.sourceDates.channel){R={staff:{},channel:{}};J('staff',ownClock.statDate,true);J('channel',ownClock.statDate,true);}
      var t = function(o, n, c) {
        c = text(c);
        var m = n + ":" + c;
        if (!(!o.statDate || !c || o.seen[m])) {
          o.seen[m] = true;
          var l = R[n][c];
          l && (o.values[0].month += l.month, o.values[0].previous += l.previous);
        }
      }, k = t, _ = C(tables.ownStaff, "staff_no"), P = {}, D = {}, q = [];
      for (e = 0; e < _.length; e++) {
        var N = _[e], h = I(N.staff_no, N.staff_name, N.team, N.branch, N.grid, "staff");
        h.isOwn = true, h.statDate=ownClock.statDate,h.key = "own:" + h.code, h.values[0].month = h.statDate?0:null, h.values[0].previous = h.statDate?0:null, h.seen = {}, P[h.code] = h, D["manager" + e] = h.code, q.push("#{manager" + e + "}"), g.push(h);
      }
      for (e = 0; e < _.length; e++) t(P[text(_[e].staff_no)], "staff", _[e].staff_no);
      if (q.length) {
        var f = pagedSql("SELECT manager_no,staff_no,branch_company,grid_name FROM " + tables.selfTeam + " WHERE manager_no IN (" + q.join(",") + ")" + scope("branch_company", "grid_name", D), D, "manager_no,staff_no");
        for (e = 0; e < f.length; e++) T(f[e].branch_company, f[e].grid_name) && t(P[text(f[e].manager_no)], "staff", f[e].staff_no);
        for (f = pagedSql("SELECT manager_no,channel_code FROM " + tables.chnManager + " WHERE manager_no IN (" + q.join(",") + ")", D, "manager_no,channel_code"), e = 0; e < f.length; e++) {
          var L = G[text(f[e].channel_code)] || j["channel:" + text(f[e].channel_code)];
          (!L || T(L.branch, L.grid)) && t(P[text(f[e].manager_no)], "channel", f[e].channel_code);
        }
      }
      for (e = 0; e < _.length; e++) delete P[text(_[e].staff_no)].seen;
    }
    if (a.managerCode) {
      var V = g.filter(function(t2) {
        return t2.isOwn && t2.code === a.managerCode;
      })[0];
      if (!V) throw new Error("无权查看该网格经理");
      var A = { query: Params.query, kind: Params.kind, gridIds: Params.gridIds, productId: Params.productId };
      try {
        Params.query = a.managerCode, Params.productId = a.productId, Params.kind = "own", Params.gridIds = JSON.stringify(Object.keys(y));
        var Y = ownSearch(r).filter(function(t2) {
          return t2.code === a.managerCode;
        });
        V.children = Y.length ? Y[0].children : [];
      } finally {
        Params.query = A.query, Params.kind = A.kind, Params.gridIds = A.gridIds, Params.productId = A.productId;
      }
    }
    if(a.team==='own')applyClock(r,ownClock);
    if(a.team)r.dateLabel=(a.team==='own'?r.statDate:r.sourceDates[a.team==='people'||a.team==='tail'?'staff':'channel'])||'暂无';
    if (text(Params.exportMode) === "1") {
      var t = function(o) {
        return a.filter = o, createTeamControlEngine().build(g, a, { statDate: r.statDate, organization: r.organization, exportAll: true }).items.map(function(n) {
          return { code: n.code, name: n.name, role: n.role, team: n.team, branchId: n.branchId, gridId: n.gridId,statDate:n.statDate, metric: n.metric };
        });
      }, aa = t;
      if (a.managerCode) throw new Error("请返回队伍列表导出低产与异动明细");
      var W = { statDate: r.statDate, criteria: createTeamControlEngine().criteria(a) }, $ = a.filter;
      return a.page = 1, a.pageSize = 100, W.low = t("low"), W.change = t("change"), dateResult(W,r);
    }
    var v = createTeamControlEngine().build(g, a, { statDate: r.statDate, organization: r.organization });
    if (v.hasManager = !!(v.manager && v.manager.code), a.team && a.team !== "own" && v.items.length) {
      var X = Params.kind;
      try {
        Params.kind = a.team === "people" ? "people" : "channels", attachSearchManagers(v.items, r);
      } finally {
        Params.kind = X;
      }
    }
    return dateResult(v,r);
  }
