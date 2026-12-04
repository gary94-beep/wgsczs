  function ownSearch(s) {
    applyClock(s,alignedClock(s,false));s.dateLabel=s.statDate||'暂无共同日期';s.dailyDateLabel=s.dailyStatDate?s.dailyStatDate+(s.dailyStatHour?' '+s.dailyStatHour+':00':''):'暂无共同日批次';s.dateLabel=s.statDate||'暂无共同日期';
    var I = text(Params.query).toLowerCase();
    if (!I && Params.funCode !== "wgsc_teamControl" || I.length > 100) throw new Error("查询参数无效");
    var t = { ownQuery: I }, i = {}, g = [], A = [], R = selectedGridClause(t, s, "d"), P = "SELECT d.* FROM " + latestDimension(tables.ownStaff, "staff_no") + " d WHERE 1=1" + scope("d.branch", "d.grid", t) + R + (I ? " AND LOCATE(#{ownQuery},LOWER(CONCAT(COALESCE(d.staff_name,''),' ',COALESCE(d.staff_no,''))))>0" : ""), T = pagedSql(P, t, "staff_no"), h = Params.productId ? [product(Params.productId)] : products;
    function p() {
      return h.map(function(c) {
        return { productId: c.productId, productName: c.productName, unit: c.unit, day: s.dailyStatDate ? 0 : null, month: s.statDate ? 0 : null, previous: s.statDate ? 0 : null };
      });
    }
    function v(c, n, J, H, N, G, Q) {
      if (n = text(n), !!n) {
        var W = JSON.stringify([N, n]);
        if (!c.childMap[W]) {
          var U = N === "staff" && n === c.code, x = { key: W, code: n, name: text(J) || n, role: text(H), entityType: N, relation: U ? "本人" : N === "staff" ? "所管人员" : "所管渠道", branchId: G, gridId: gridId(G, Q), values: p() };
          c.childMap[W] = x, c.children.push(x);
        }
      }
    }
    for (var a = 0; a < T.length; a++) {
      var r = T[a], b = text(r.staff_no);
      if (b) {
        var d = { key: "own:" + b, code: b, name: text(r.staff_name) || b, role: text(r.team), isOwn: true, branchId: r.branch, gridId: gridId(r.branch, r.grid), values: p(), children: [], childMap: {} };
        i[b] = d, A.push(b), g.push(d), v(d, b, d.name, d.role, "staff", r.branch, r.grid);
      }
    }
    if (!A.length) return g;
    var C = A.map(function(c, n) {
      return t["ownManager" + n] = c, "#{ownManager" + n + "}";
    }).join(","), l = pagedSql("SELECT * FROM " + tables.selfTeam + " WHERE manager_no IN (" + C + ")" + scope("branch_company", "grid_name", t), t, "id");
    for (a = 0; a < l.length; a++) r = l[a], v(i[text(r.manager_no)], r.staff_no, r.staff_name, r.team_type, "staff", r.branch_company, r.grid_name);
    l = pagedSql("SELECT * FROM " + tables.chnManager + " WHERE manager_no IN (" + C + ")", t, "id");
    var y = {}, f = [];
    for (a = 0; a < l.length; a++) text(l[a].channel_code) && !y[text(l[a].channel_code)] && (y[text(l[a].channel_code)] = {}, f.push(text(l[a].channel_code)));
    if (f.length) {
      var M = f.map(function(c, n) {
        return t["ownChannel" + n] = c, "#{ownChannel" + n + "}";
      }).join(","), L = pagedSql("SELECT chn_code,branch,grid FROM " + latestDimension(tables.channelInfo, "chn_code") + " d WHERE chn_code IN (" + M + ")", t, "chn_code");
      for (a = 0; a < L.length; a++) y[text(L[a].chn_code)] = L[a];
      for (var m = [], j = s.dailyStatDate ? [tables.channel, tables.channelDay] : [tables.channel], O = 0; O < j.length; O++) m = m.concat(pagedSql("SELECT DISTINCT channel_code AS chn_code,branch_company AS branch,grid_name AS grid FROM " + j[O] + " WHERE channel_code IN (" + M + ")" + scope("branch_company", "grid_name", t), t, "chn_code,branch,grid"));
      for (a = 0; a < m.length; a++) y[text(m[a].chn_code)].branch || (y[text(m[a].chn_code)] = m[a]);
      for (a = 0; a < l.length; a++) {
        r = l[a], d = i[text(r.manager_no)];
        var S = y[text(r.channel_code)] || {};
        user.role !== "city" && S.branch && (S.branch !== user.branchName || user.role === "grid" && S.grid !== user.gridName) || v(d, r.channel_code, r.channel_name, r.channel_type, "channel", S.branch || d.branchId, S.grid || d.gridId.split("::").slice(1).join("::"));
      }
    }
    var q = { staff: {}, channel: {} }, D = { staff: {}, channel: {} };
    for (a = 0; a < g.length; a++) for (var u = 0; u < g[a].children.length; u++) {
      var _ = g[a].children[u];
      q[_.entityType][_.code] = true;
    }
    function E(c, n) {
      if (!(n ? !s.dailyStatDate : !s.statDate)) {
        var J = Object.keys(q[c]);
        if (J.length) for (var H = c === "staff" ? "staff_no" : "channel_code", N = { ownCutoff: n ? s.dailyStamp : s.statDate }, G = J.map(function(z, k) {
          return N["ownCode" + k] = z, "#{ownCode" + k + "}";
        }).join(","), Q = n ? c === "staff" ? tables.staffDay : tables.channelDay : c === "staff" ? tables.staffCapacity : tables.channel, W = " WHERE " + H + " IN (" + G + ") AND " + (n ? "(" + dailyStamp("stat_date") + ")" : "stat_date") + "=#{ownCutoff}" + scope("branch_company", "grid_name", N) + (n ? "" : " AND prod_period_type IN ('mon','last_mon')") + " AND product_name IN (" + h.map(capacityProductNames).join(",") + ")", U = pagedSql("SELECT " + H + " AS code,product_name," + (n ? "'day'" : "prod_period_type") + " AS period,SUM(capacity) AS capacity,SUM(CASE WHEN capacity IS NULL OR capacity<0 THEN 1 ELSE 0 END) AS invalid_count FROM " + Q + W + " GROUP BY " + H + ",product_name" + (n ? "" : ",prod_period_type"), N, "code,product_name,period"), x = 0; x < U.length; x++) {
          var F = U[x];
          if (Number(F.invalid_count) > 0) throw new Error("产能包含空值或负数，请修正源数据");
          var Y = JSON.stringify([text(F.code), product(F.product_name).productId, F.period]);
          D[c][Y] = (D[c][Y] || 0) + num(F.capacity);
        }
      }
    }
    for (E("staff", false), E("staff", true), E("channel", false), E("channel", true), a = 0; a < g.length; a++) {
      for (d = g[a], u = 0; u < d.children.length; u++) {
        _ = d.children[u];
        for (var e = 0; e < _.values.length; e++) for (var o = 0; o < 3; o++) {
          var w = ["day", "month", "previous"][o], B = ["day", "mon", "last_mon"][o];
          if (_.values[e][w] !== null) {
            var K = D[_.entityType][JSON.stringify([_.code, _.values[e].productId, B])] || 0;
            _.values[e][w] = K, d.values[e][w] += K;
          }
        }
      }
      delete d.childMap, d.children.sort(function(c, n) {
        return (c.relation === "本人" ? -1 : n.relation === "本人" ? 1 : 0) || c.name.localeCompare(n.name);
      });
    }
    return g;
  }
  function attachSearchManagers(s, I) {
    if (!s.length) return;
    var t = {}, i = {}, g = [], A = {}, R = [];
    function P(e, o) {
      e = text(e), e && (i[e] || (i[e] = [], g.push(e)), i[e].indexOf(o) < 0 && i[e].push(o));
    }
    function T(e, o, w, B) {
      return JSON.stringify([e, o, text(w), text(B)]);
    }
    for (var h = 0; h < s.length; h++) {
      var p = s[h];
      if (p.managers = [], Params.kind === "people" || p.role !== "末梢渠道") P(p.code, p);
      else {
        var v = parse(text(p.code).replace(/^tail:/, ""));
        if (Object.prototype.toString.call(v) !== "[object Array]") continue;
        var a = p.gridId.split("::").slice(1).join("::"), r = T(p.branchId, a, v[0], v[1]);
        A[r] = p, R.push({ branch: p.branchId, grid: a, agent: v[0], name: v[1] });
      }
    }
    if (R.length) {
      for (var b = R.map(function(e, o) {
        return t["tagBranch" + o] = e.branch, t["tagGrid" + o] = e.grid, t["tagAgent" + o] = e.agent, t["tagName" + o] = e.name, "(d.branch=#{tagBranch" + o + "} AND d.grid=#{tagGrid" + o + "} AND d.agent=#{tagAgent" + o + "} AND d.chn_name=#{tagName" + o + "})";
      }).join(" OR "), d = [{ table: tables.staffCapacity, date: I.sourceDates.staff }, { table: tables.staffDay, date: I.sourceBatches.staff.stamp }], C = [], l = 0; l < d.length; l++) if (d[l].date) {
        t.tagDate = d[l].date;
        var y = "SELECT DISTINCT d.branch,d.grid,d.agent,d.chn_name,c.channel_code FROM " + latestDimension(tables.terminal, "staff_no") + " d INNER JOIN " + d[l].table + " c ON c.staff_no=d.staff_no AND c.branch_company=d.branch AND c.grid_name=d.grid WHERE (" + b + ") AND " + (l ? "(" + dailyStamp("c.stat_date") + ")" : "c.stat_date") + "=#{tagDate}" + (l ? "" : " AND c.prod_period_type='mon'") + scope("d.branch", "d.grid", t);
        C = C.concat(pagedSql(y, t, "branch,grid,agent,chn_name,channel_code"));
      }
      for (h = 0; h < C.length; h++) {
        var f = C[h], M = A[T(f.branch, f.grid, f.agent, f.chn_name)];
        M && P(f.channel_code, M);
      }
    }
    if (g.length) {
      var L = g.map(function(e, o) {
        return t["tagCode" + o] = e, "#{tagCode" + o + "}";
      }).join(","), m = Params.kind === "people", j = m ? tables.selfTeam : tables.chnManager, O = m ? "staff_no" : "channel_code", S = pagedSql("SELECT DISTINCT l." + O + " AS object_code,m.staff_no AS manager_code,m.staff_name AS manager_name,m.team AS manager_role FROM " + j + " l INNER JOIN " + latestDimension(tables.ownStaff, "staff_no") + " m ON m.staff_no=l.manager_no WHERE l." + O + " IN (" + L + ")" + scope("m.branch", "m.grid", t) + (m ? scope("l.branch_company", "l.grid_name", t) : ""), t, "object_code,manager_code");
      for (h = 0; h < S.length; h++) {
        f = S[h];
        for (var q = i[text(f.object_code)] || [], D = 0; D < q.length; D++) {
          for (var u = q[D].managers, _ = false, E = 0; E < u.length; E++) u[E].code === text(f.manager_code) && (_ = true);
          _ || u.push({ code: text(f.manager_code), name: text(f.manager_name) || "姓名未维护", role: text(f.manager_role) || "岗位未维护" });
        }
      }
    }
  }
