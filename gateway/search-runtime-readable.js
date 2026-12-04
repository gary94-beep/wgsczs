// Search gateway compatibility build SEARCH_FLAT_20261204A. ES5.
function createTeamControlEngine() {
  var teams = [{ id: "own", name: "网格经理", unit: "人", icon: "users" }, { id: "people", name: "行随销", unit: "人", icon: "user" }, { id: "halls", name: "营业厅", unit: "个", icon: "store" }, { id: "stars", name: "3星+渠道", unit: "个", icon: "star" }, { id: "tail", name: "末梢渠道", unit: "个", icon: "store" }], roles = ["店长", "渠道经理", "商企经理", "社区经理"];
  function number(value) {
    if (value == null || String(value).trim() === "") return null;
    var n = Number(value);
    return isFinite(n) && n >= 0 ? n : null;
  }
  function criteria(p) {
    var out = {}, defaults = { threshold: 1, declineRate: 10, declineValue: 1 };
    for (var k in defaults) if (out[k] = p[k] === void 0 ? defaults[k] : number(p[k]), out[k] === null) throw new Error("盯控标准必须为非负有限数值");
    if (out.declineRate > 100) throw new Error("日均下降率不能超过100%");
    return out;
  }
  function metric(record, p, date) {
    for (var value = null, values = record.values || [], i = 0; i < values.length; i++) values[i].productId === p.productId && (value = values[i]);
    var known = /^\d{4}-\d{2}-\d{2}$/.test(date || ""), d = known ? /* @__PURE__ */ new Date(date + "T00:00:00Z") : null, days = d ? d.getUTCDate() : 0, previousDays = d ? Math.min(days, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 0)).getUTCDate()) : 0, month = known ? number(value ? value.month : 0) : null, previous = known && p.metricMode !== "low" ? number(value ? value.previous : 0) : null, average = month === null || !days ? null : month / days, previousAverage = previous === null || !previousDays ? null : previous / previousDays, difference = average === null || previousAverage === null ? null : average - previousAverage, rate = difference === null || previousAverage === 0 ? null : difference / previousAverage * 100;
    return {statDate:date, month: month, previous: previous, monthAverage: average, previousAverage: previousAverage, changeValue: difference, changeRate: rate, low: p.metricMode === "change" ? null : month !== null && month <= p.threshold, change: p.metricMode === "low" ? null : difference !== null && difference < 0 && rate !== null && -rate + 1e-9 >= p.declineRate && -difference + 1e-9 >= p.declineValue, unit: value && value.unit || "户", productId: p.productId, productName: value && value.productName || p.productId };
  }
  function role(record) {
    return record.isOwn && record.role === "商企经理1" ? "商企经理" : record.role;
  }
  function category(record) {
    return record.isOwn ? "own" : record.role === "营业厅" ? "halls" : record.role === "三星+渠道" || record.role === "3星+渠道" ? "stars" : record.role === "末梢渠道" ? "tail" : "people";
  }
  function enrich(record, p, date) {
    var out = {};
    for (var k in record) out[k] = record[k];
    return out.rawRole = record.role, out.role = role(record), out.team = category(record), out.metric = metric(record, p, Object.prototype.hasOwnProperty.call(record,'statDate')?record.statDate:date), out;
  }
  function stats(list, known, mode) {
    known=known&&list.every(function(r){return r.metric.month!==null;});
    for (var low = 0, change = 0, i = 0; i < list.length; i++) list[i].metric.low && low++, list[i].metric.change && change++;
    return { total: list.length, low: known && mode !== "change" ? low : null, change: known && mode !== "low" ? change : null, lowRate: known && mode !== "change" && list.length ? low / list.length * 100 : null, changeRate: known && mode !== "low" && list.length ? change / list.length * 100 : null };
  }
  function copyTeam(t, s) {
    return { id: t.id, name: t.name, unit: t.unit, icon: t.icon, total: s.total, low: s.low, change: s.change, lowRate: s.lowRate, changeRate: s.changeRate };
  }
  function build(records, params, options) {
    var p = criteria(params);
    if (p.productId = params.productId || "newNumbers", p.metricMode = params.metricMode || "both", ["both", "low", "change"].indexOf(p.metricMode) < 0) throw new Error("统计类型无效");
    var date = options.statDate || "", known = !!date, all = [], i, j;
    for (i = 0; i < records.length; i++) (!params.branchId || records[i].branchId === params.branchId) && (!params.gridId || records[i].gridId === params.gridId) && all.push(enrich(records[i], p, date));
    var teamStats = teams.map(function(t) {
      return copyTeam(t, stats(all.filter(function(r) {
        return r.team === t.id;
      }), known, p.metricMode));
    }), matrix = [];
    if (!params.gridId) {
      var regions = params.branchId ? (options.organization.grids || []).filter(function(g) {
        return g.branchId === params.branchId;
      }) : options.organization.branches || [];
      for (i = 0; i < regions.length; i++) {
        var region = regions[i], grid = !!params.branchId, id = grid ? region.gridId : region.branchId, row = { id: id, name: grid ? region.gridName : region.branchName, branchId: region.branchId, cells: [] }, subset = all.filter(function(r) {
          return (grid ? r.gridId : r.branchId) === id;
        });
        for (j = 1; j < teams.length; j++) {
          var idTeam = teams[j].id, s = stats(subset.filter(function(r) {
            return r.team === idTeam;
          }), known, p.metricMode);
          row.cells.push({ team: idTeam, lowRate: s.lowRate, changeRate: s.changeRate, total: s.total, low: s.low, change: s.change });
        }
        matrix.push(row);
      }
    }
    var selectedTeam = params.team || "", list = all.filter(function(r) {
      return !selectedTeam || r.team === selectedTeam;
    }), roleStats = [];
    for (i = 0; i < roles.length; i++) roleStats.push({ role: roles[i], stats: stats(list.filter(function(r) {
      return r.isOwn && r.role === roles[i];
    }), known, p.metricMode) });
    var manager = null;
    if (params.managerCode) {
      for (i = 0; i < all.length; i++) all[i].isOwn && all[i].code === params.managerCode && (manager = all[i]);
      if (!manager) throw new Error("无权查看该网格经理或对象不存在");
      list = (manager.children || []).filter(function(c) {
        return !params.relation || c.relation === params.relation;
      }).map(function(c) {
        var r = enrich(c, p, date);
        return r.managers = [{ code: manager.code, name: manager.name, role: manager.role }], r;
      });
    } else params.role && (list = list.filter(function(r) {
      return r.role === params.role;
    }));
    var filter = params.filter || "all";
    if (["all", "low", "change"].indexOf(filter) < 0) throw new Error("盯控分类无效");
    list = list.filter(function(r) {
      return filter === "all" || r.metric[filter];
    });
    var query = String(params.query || "").trim().toLowerCase();
    query && (list = list.filter(function(r) {
      return (String(r.name) + " " + String(r.code)).toLowerCase().indexOf(query) >= 0;
    })), list.sort(function(a, b) {
      return filter === "change" ? a.metric.changeValue - b.metric.changeValue || String(a.name).localeCompare(String(b.name)) : (a.metric.month === null ? 1 / 0 : a.metric.month) - (b.metric.month === null ? 1 / 0 : b.metric.month) || String(a.name).localeCompare(String(b.name));
    });
    var page = Number(params.page || 1), size = Number(params.pageSize || 30);
    if (!isFinite(page) || page < 1 || Math.floor(page) !== page || !isFinite(size) || size < 1 || size > 100 || Math.floor(size) !== size) throw new Error("分页参数无效");
    var items = (options.exportAll ? list : list.slice((page - 1) * size, page * size)).map(function(r) {
      var out = {};
      for (var k2 in r) k2 !== "children" && (out[k2] = r[k2]);
      return out;
    }), selected = teamStats.filter(function(t) {
      return t.id === selectedTeam;
    })[0], managerResult = null;
    if (manager) {
      managerResult = {};
      for (var k in manager) k !== "children" && (managerResult[k] = manager[k]);
    }
    return { statDate: date, monthlyOnly: true, criteria: p, organization: options.organization, overview: stats(all.filter(function(r) {
      return r.team !== "own";
    }), known, p.metricMode), teams: teamStats, summary: selected || stats(all, known, p.metricMode), roles: roleStats, regions: matrix, manager: managerResult, items: options.exportAll || params.team || params.managerCode ? items : [], pagination: { page: page, pageSize: size, total: list.length, hasMore: page * size < list.length } };
  }
  return { teams: teams, roles: roles, build: build, criteria: criteria, metric: metric };
}
var _wssPhase='bootstrap';
var _wssTables = { regionDay: "app_open_api_c002_wgsc_reg_capacity_d_1", channelDay: "app_open_api_c002_wgsc_chn_capacity_d_1", staffDay: "app_open_api_c002_wgsc_stf_capacity_d_1", region: "app_open_api_c003_wgsc_region_capacity_1", channel: "app_open_api_c001_wgsc_chn_capacity_1", staffCapacity: "app_open_api_c003_wgsc_staff_capacity_1", channelInfo: "app_open_api_c003_wgsc_chn_level_1", terminal: "app_open_api_c002_wgsc_staff_terminal_1", staff: "app_open_api_c003_wgsc_staff_1", permission: "app_open_api_c003_wgsc_permission_1", staffTargets: "app_open_api_c001_wgsc_staff_target_m_1", ownStaff: "app_open_api_c001_wgsc_staff_own_team_1", selfTeam: "app_open_api_c001_wgsc_self_team_1", chnManager: "app_open_api_c001_wgsc_chn_manager_1" }, _wssProducts = [{ productId: "newNumbers", productName: "放号", unit: "户" }, { productId: "plan119", productName: "高套（129+）", unit: "户" }, { productId: "terminal", productName: "终端合约", unit: "单" }, { productId: "homeBroadband", productName: "手宽新增", unit: "户" }, { productId: "gigabit", productName: "千兆运营", unit: "户" }], _wssUser;
function _wss0(v) {
    return String(v == null ? "" : v).replace(/^\s+|\s+$/g, "");
  }

function _wss1(v) {
    for (var i = 0; i < 3 && typeof v == "string"; i++) try {
      v = JSON.parse(v);
    } catch (e) {
      break;
    }
    return v;
  }

function _wss2(v, keys) {
    for (var q = [_wss1(v)], i = 0; i < q.length && i < 1e3; i++) {
      var o = _wss1(q[i]);
      if (!(!o || typeof o != "object")) {
        for (var j = 0; j < keys.length; j++) if (o[keys[j]] !== void 0 && o[keys[j]] !== null && o[keys[j]] !== "") return o[keys[j]];
        for (var k in o) Object.prototype.hasOwnProperty.call(o, k) && q.push(o[k]);
      }
    }
    return "";
  }

function _wss3(query, args, reading) {
 var _wssMatch=String(query).match(/(?:FROM|JOIN)\s+([a-zA-Z0-9_]+)/i);_wssPhase='SQL:'+(_wssMatch?_wssMatch[1]:'query');
    var res = _wss1(CustomizeUtil.abilitySql(query, args || {}));
    if (!res || typeof res != "object") throw new Error("SQL返回结构异常");
    if (res.retCode !== void 0 && String(res.retCode) !== "0") throw new Error(res.retMsg || "SQL执行失败");
    if (res.code !== void 0 && ["0", "200"].indexOf(String(res.code)) < 0) throw new Error(res.message || "SQL执行失败");
    if (!reading) return res;
    var data = _wss1(res.data);
    if (!data || Object.prototype.toString.call(data.results) !== "[object Array]") throw new Error("SQL查询缺少data.results");
    return data.results;
  }

function _wss4(v) {
    if (v == null || _wss0(v) === "" || !isFinite(Number(v)) || Number(v) < 0) throw new Error("数值必须非负且有限");
    return Number(v);
  }

function _wss5(n) {
    return n < 10 ? "0" + n : "" + n;
  }

function _wss6(d) {
    return d.getUTCFullYear() + "-" + _wss5(d.getUTCMonth() + 1) + "-" + _wss5(d.getUTCDate());
  }

function _wss7(v) {
    var s;
    if (Object.prototype.toString.call(v) === "[object Date]") s = v.getFullYear() + "-" + _wss5(v.getMonth() + 1) + "-" + _wss5(v.getDate());
    else if (typeof v == "number" && isFinite(v)) {
      var d1 = new Date(v + 288e5);
      s = d1.getUTCFullYear() + "-" + _wss5(d1.getUTCMonth() + 1) + "-" + _wss5(d1.getUTCDate());
    } else {
      s = _wss0(v), s = s.replace(/[T\s].*$/, "").slice(0, 10), s = s.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3"), s = s.replace(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/, function(_, y, m2, d) {
        return y + "-" + ("0" + m2).slice(-2) + "-" + ("0" + d).slice(-2);
      });
      var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      m && (s = m[1] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[3]).slice(-2));
    }
    var d2 = /* @__PURE__ */ new Date(s + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || isNaN(d2.getTime()) || _wss6(d2) !== s) throw new Error("无效日期：" + v + "（类型：" + typeof v + "）");
    return s;
  }

function _wss8(v) {
    v = _wss0(v), (v === "129+高套" || v === "119+套餐") && (v = "plan119"), v === "手宽归档" && (v = "homeBroadband");
    for (var i = 0; i < _wssProducts.length; i++) if (_wssProducts[i].productName === v || _wssProducts[i].productId === v) return _wssProducts[i];
    throw new Error("未知产品：" + v + "；高套统一使用129+口径");
  }

function _wss9(b, g) {
    return b + "::" + g;
  }

function _wss10(value) {
    var s = String(value || "").replace(/^\s+|\s+$/g, "").replace(/^['"]+|['"]+$/g, "").replace(/\s/g, ""), m = s.match(/1\d{10}/);
    return m ? m[0] : s;
  }

function _wss11(phone) {
    var a = _wss3("SELECT name,phone,role,branch,grid,super_admin FROM " + _wssTables.permission + " WHERE phone=#{phone} AND enabled=1 ORDER BY id DESC LIMIT 1", { phone: phone }, true);
    if (!a || a.length === 0) throw new Error("该手机号无有效权限");
    var p = a[0];
    if (p.role = { 1: "city", 2: "branch", 3: "grid" }[String(p.role)], ["city", "branch", "grid"].indexOf(p.role) < 0 || p.role !== "city" && !p.branch || p.role === "grid" && !p.grid) throw new Error("权限记录缺少组织范围");
    return { name: p.name, phone: p.phone, role: p.role, cityName: "中山市", branchName: p.branch || "", branchId: p.role === "city" ? "" : p.branch, gridName: p.grid || "", gridId: p.role === "grid" ? _wss9(p.branch, p.grid) : "", isSuperAdmin: Number(p.super_admin) === 1 };
  }

function _wss12() {
    var token = _wss0(Params.token);
    if (!token) throw new Error("00008: token不能为空");
    var redis = _wss1(CustomizeUtil.redisGet({ key: token })), v = _wss1(redis && redis.data !== void 0 ? redis.data : redis);
    if (v = _wss1(v && v.value !== void 0 ? v.value : v), !v) throw new Error("00008: token已过期");
    var phone = _wss10(_wss2(v, ["userphone", "phone", "mobile", "userPhone", "mobileno"]));
    if (/^1\d{10}$/.test(phone) || (phone = _wss10(_wss2(CustomizeUtil.getMobile(token), ["userphone", "phone", "mobile", "userPhone", "mobileno"]))), !/^1\d{10}$/.test(phone)) throw new Error("00008: token未解析到手机号");
    return _wss11(phone);
  }

function _wss13(b, g, args) {
    var s = "";
    return _wssUser.role !== "city" && (args.authBranch = _wssUser.branchName, s += " AND " + b + "=#{authBranch}"), _wssUser.role === "grid" && (args.authGrid = _wssUser.gridName, s += " AND " + g + "=#{authGrid}"), s;
  }

function _wss14(table) {
    var args = {}, a = _wss3("SELECT MAX(stat_date) AS stat_date FROM " + table + " WHERE 1=1" + _wss13("branch_company", "grid_name", args), args, true);
    if (!a[0] || !a[0].stat_date) return "";
    var raw = a[0].stat_date;
    try {
      return _wss7(raw);
    } catch (e) {
      throw new Error("latest()失败：table=" + table + " raw=" + JSON.stringify(raw) + " type=" + typeof raw + " message=" + e.message);
    }
  }

function _wss15(column) {
    return "CASE WHEN SUBSTRING(" + column + ",5,1) IN ('-','/') THEN CONCAT(REPLACE(REPLACE(SUBSTRING(" + column + ",1,10),'/',''),'-',''),CASE WHEN LENGTH(" + column + ")>=13 THEN SUBSTRING(" + column + ",12,2) ELSE '' END) ELSE SUBSTRING(" + column + ",1,10) END";
  }

function _wss16(table) {
    var args = {}, rows = _wss3("SELECT MAX(" + _wss15("stat_date") + ") AS stat_date FROM " + table + " WHERE 1=1" + _wss13("branch_company", "grid_name", args), args, true), stamp = rows[0] && rows[0].stat_date ? _wss0(rows[0].stat_date) : "";
    if (stamp && !/^\d{8}(\d{2})?$/.test(stamp)) throw new Error("日表统计日期格式异常");
    if (stamp.length === 10 && Number(stamp.slice(8)) > 23) throw new Error("日表统计小时无效");
    return { date: stamp ? _wss7(stamp.slice(0, 8)) : "", hour: stamp.length === 10 ? stamp.slice(8) : "", stamp: stamp };
  }

function _wss17(data, periodValue) {
    var ids = _wss1(Params.gridIds || "[]"), allowed = {}, out = [];
    if (Object.prototype.toString.call(ids) !== "[object Array]") throw new Error("gridIds须为数组");
    for (var i = 0; i < data.organization.grids.length; i++) allowed[data.organization.grids[i].gridId] = true;
    for (i = 0; i < ids.length; i++) if (!allowed[ids[i]]) throw new Error("无权访问该网格");
    var source = periodValue === "day" ? data.dailyRows : data.rows;
    for (i = 0; i < source.length; i++) (!ids.length || ids.indexOf(source[i].gridId) >= 0) && (!Params.productId || source[i].productId === Params.productId) && out.push(source[i]);
    return out;
  }

function _wss18() {
    function goalValue(value) {
      var raw = _wss0(value), n = raw === "" ? null : Number(raw);
      return n !== null && (!isFinite(n) || n < 0) ? null : n;
    }
    for (var rows = _wss22("SELECT id,team_type,product_id,month_base_target,month_challenge_target FROM " + _wssTables.staffTargets, {}, "id DESC"), goals = {}, i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!(["行销经理", "商企经理", "装维随销"].indexOf(_wss0(r.team_type)) < 0)) {
        var p;
        try {
          p = _wss8(r.product_id);
        } catch (e) {
          continue;
        }
        var key = JSON.stringify([_wss0(r.team_type), p.productId]);
        Object.prototype.hasOwnProperty.call(goals, key) || (goals[key] = { base: goalValue(r.month_base_target), challenge: goalValue(r.month_challenge_target) });
      }
    }
    return goals;
  }

function _wss19(s) {
    _wss31(s,_wss33(s,false));s.dateLabel=s.statDate||'暂无共同日期';s.dateLabel=s.statDate||'暂无共同日期';s.dailyDateLabel=s.dailyStatDate?s.dailyStatDate+(s.dailyStatHour?' '+s.dailyStatHour+':00':''):'暂无共同日批次';s.dateLabel=s.statDate||'暂无共同日期';
    var I = _wss0(Params.query).toLowerCase();
    if (!I && Params.funCode !== "wgsc_teamControl" || I.length > 100) throw new Error("查询参数无效");
    var t = { ownQuery: I }, i = {}, g = [], A = [], R = _wss24(t, s, "d"), P = "SELECT d.* FROM " + _wss23(_wssTables.ownStaff, "staff_no") + " d WHERE 1=1" + _wss13("d.branch", "d.grid", t) + R + (I ? " AND LOCATE(#{ownQuery},LOWER(CONCAT(COALESCE(d.staff_name,''),' ',COALESCE(d.staff_no,''))))>0" : ""), T = _wss22(P, t, "staff_no"), h = Params.productId ? [_wss8(Params.productId)] : _wssProducts;
    function p() {
      return h.map(function(c) {
        return { productId: c.productId, productName: c.productName, unit: c.unit, day: s.dailyStatDate ? 0 : null, month: s.statDate ? 0 : null, previous: s.statDate ? 0 : null };
      });
    }
    function v(c, n, J, H, N, G, Q) {
      if (n = _wss0(n), !!n) {
        var W = JSON.stringify([N, n]);
        if (!c.childMap[W]) {
          var U = N === "staff" && n === c.code, x = { key: W, code: n, name: _wss0(J) || n, role: _wss0(H), entityType: N, relation: U ? "本人" : N === "staff" ? "所管人员" : "所管渠道", branchId: G, gridId: _wss9(G, Q), values: p() };
          c.childMap[W] = x, c.children.push(x);
        }
      }
    }
    for (var a = 0; a < T.length; a++) {
      var r = T[a], b = _wss0(r.staff_no);
      if (b) {
        var d = { key: "own:" + b, code: b, name: _wss0(r.staff_name) || b, role: _wss0(r.team), isOwn: true, branchId: r.branch, gridId: _wss9(r.branch, r.grid), values: p(), children: [], childMap: {} };
        i[b] = d, A.push(b), g.push(d), v(d, b, d.name, d.role, "staff", r.branch, r.grid);
      }
    }
    if (!A.length) return g;
    var C = A.map(function(c, n) {
      return t["ownManager" + n] = c, "#{ownManager" + n + "}";
    }).join(","), l = _wss22("SELECT * FROM " + _wssTables.selfTeam + " WHERE manager_no IN (" + C + ")" + _wss13("branch_company", "grid_name", t), t, "id");
    for (a = 0; a < l.length; a++) r = l[a], v(i[_wss0(r.manager_no)], r.staff_no, r.staff_name, r.team_type, "staff", r.branch_company, r.grid_name);
    l = _wss22("SELECT * FROM " + _wssTables.chnManager + " WHERE manager_no IN (" + C + ")", t, "id");
    var y = {}, f = [];
    for (a = 0; a < l.length; a++) _wss0(l[a].channel_code) && !y[_wss0(l[a].channel_code)] && (y[_wss0(l[a].channel_code)] = {}, f.push(_wss0(l[a].channel_code)));
    if (f.length) {
      var M = f.map(function(c, n) {
        return t["ownChannel" + n] = c, "#{ownChannel" + n + "}";
      }).join(","), L = _wss22("SELECT chn_code,branch,grid FROM " + _wss23(_wssTables.channelInfo, "chn_code") + " d WHERE chn_code IN (" + M + ")", t, "chn_code");
      for (a = 0; a < L.length; a++) y[_wss0(L[a].chn_code)] = L[a];
      for (var m = [], j = s.dailyStatDate ? [_wssTables.channel, _wssTables.channelDay] : [_wssTables.channel], O = 0; O < j.length; O++) m = m.concat(_wss22("SELECT DISTINCT channel_code AS chn_code,branch_company AS branch,grid_name AS grid FROM " + j[O] + " WHERE channel_code IN (" + M + ")" + _wss13("branch_company", "grid_name", t), t, "chn_code,branch,grid"));
      for (a = 0; a < m.length; a++) y[_wss0(m[a].chn_code)].branch || (y[_wss0(m[a].chn_code)] = m[a]);
      for (a = 0; a < l.length; a++) {
        r = l[a], d = i[_wss0(r.manager_no)];
        var S = y[_wss0(r.channel_code)] || {};
        _wssUser.role !== "city" && S.branch && (S.branch !== _wssUser.branchName || _wssUser.role === "grid" && S.grid !== _wssUser.gridName) || v(d, r.channel_code, r.channel_name, r.channel_type, "channel", S.branch || d.branchId, S.grid || d.gridId.split("::").slice(1).join("::"));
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
        }).join(","), Q = n ? c === "staff" ? _wssTables.staffDay : _wssTables.channelDay : c === "staff" ? _wssTables.staffCapacity : _wssTables.channel, W = " WHERE " + H + " IN (" + G + ") AND " + (n ? "(" + _wss15("stat_date") + ")" : "stat_date") + "=#{ownCutoff}" + _wss13("branch_company", "grid_name", N) + (n ? "" : " AND prod_period_type IN ('mon','last_mon')") + " AND product_name IN (" + h.map(_wss26).join(",") + ")", U = _wss22("SELECT " + H + " AS code,product_name," + (n ? "'day'" : "prod_period_type") + " AS period,SUM(capacity) AS capacity,SUM(CASE WHEN capacity IS NULL OR capacity<0 THEN 1 ELSE 0 END) AS invalid_count FROM " + Q + W + " GROUP BY " + H + ",product_name" + (n ? "" : ",prod_period_type"), N, "code,product_name,period"), x = 0; x < U.length; x++) {
          var F = U[x];
          if (Number(F.invalid_count) > 0) throw new Error("产能包含空值或负数，请修正源数据");
          var Y = JSON.stringify([_wss0(F.code), _wss8(F.product_name).productId, F.period]);
          D[c][Y] = (D[c][Y] || 0) + _wss4(F.capacity);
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

function _wss20(s, I) {
    if (!s.length) return;
    var t = {}, i = {}, g = [], A = {}, R = [];
    function P(e, o) {
      e = _wss0(e), e && (i[e] || (i[e] = [], g.push(e)), i[e].indexOf(o) < 0 && i[e].push(o));
    }
    function T(e, o, w, B) {
      return JSON.stringify([e, o, _wss0(w), _wss0(B)]);
    }
    for (var h = 0; h < s.length; h++) {
      var p = s[h];
      if (p.managers = [], Params.kind === "people" || p.role !== "末梢渠道") P(p.code, p);
      else {
        var v = _wss1(_wss0(p.code).replace(/^tail:/, ""));
        if (Object.prototype.toString.call(v) !== "[object Array]") continue;
        var a = p.gridId.split("::").slice(1).join("::"), r = T(p.branchId, a, v[0], v[1]);
        A[r] = p, R.push({ branch: p.branchId, grid: a, agent: v[0], name: v[1] });
      }
    }
    if (R.length) {
      for (var b = R.map(function(e, o) {
        return t["tagBranch" + o] = e.branch, t["tagGrid" + o] = e.grid, t["tagAgent" + o] = e.agent, t["tagName" + o] = e.name, "(d.branch=#{tagBranch" + o + "} AND d.grid=#{tagGrid" + o + "} AND d.agent=#{tagAgent" + o + "} AND d.chn_name=#{tagName" + o + "})";
      }).join(" OR "), d = [{ table: _wssTables.staffCapacity, date: I.sourceDates.staff }, { table: _wssTables.staffDay, date: I.sourceBatches.staff.stamp }], C = [], l = 0; l < d.length; l++) if (d[l].date) {
        t.tagDate = d[l].date;
        var y = "SELECT DISTINCT d.branch,d.grid,d.agent,d.chn_name,c.channel_code FROM " + _wss23(_wssTables.terminal, "staff_no") + " d INNER JOIN " + d[l].table + " c ON c.staff_no=d.staff_no AND c.branch_company=d.branch AND c.grid_name=d.grid WHERE (" + b + ") AND " + (l ? "(" + _wss15("c.stat_date") + ")" : "c.stat_date") + "=#{tagDate}" + (l ? "" : " AND c.prod_period_type='mon'") + _wss13("d.branch", "d.grid", t);
        C = C.concat(_wss22(y, t, "branch,grid,agent,chn_name,channel_code"));
      }
      for (h = 0; h < C.length; h++) {
        var f = C[h], M = A[T(f.branch, f.grid, f.agent, f.chn_name)];
        M && P(f.channel_code, M);
      }
    }
    if (g.length) {
      var L = g.map(function(e, o) {
        return t["tagCode" + o] = e, "#{tagCode" + o + "}";
      }).join(","), m = Params.kind === "people", j = m ? _wssTables.selfTeam : _wssTables.chnManager, O = m ? "staff_no" : "channel_code", S = _wss22("SELECT DISTINCT l." + O + " AS object_code,m.staff_no AS manager_code,m.staff_name AS manager_name,m.team AS manager_role FROM " + j + " l INNER JOIN " + _wss23(_wssTables.ownStaff, "staff_no") + " m ON m.staff_no=l.manager_no WHERE l." + O + " IN (" + L + ")" + _wss13("m.branch", "m.grid", t) + (m ? _wss13("l.branch_company", "l.grid_name", t) : ""), t, "object_code,manager_code");
      for (h = 0; h < S.length; h++) {
        f = S[h];
        for (var q = i[_wss0(f.object_code)] || [], D = 0; D < q.length; D++) {
          for (var u = q[D].managers, _ = false, E = 0; E < u.length; E++) u[E].code === _wss0(f.manager_code) && (_ = true);
          _ || u.push({ code: _wss0(f.manager_code), name: _wss0(f.manager_name) || "姓名未维护", role: _wss0(f.manager_role) || "岗位未维护" });
        }
      }
    }
  }

function _wss21() {
    if (Params.kind === "own") {
      var ownData = _wss34();
      return _wss35({ results: _wss19(ownData), statDate: ownData.statDate, dailyStatDate: ownData.dailyStatDate, dailyStatHour: ownData.dailyStatHour },ownData);
    }
    var data = _wss36(), q = _wss0(Params.query).toLowerCase(), groups = {}, result2 = [];
    if (!q || q.length > 100 || ["people", "channels"].indexOf(Params.kind) < 0) throw new Error("查询参数无效");
    for (var pi = 0; pi < 3; pi++) for (var per = pi === 2 ? "previous" : pi ? "day" : "month", source = pi === 2 ? data.periodRows.filter(function(r2) {
      return r2.period === "last_mon";
    }) : _wss17(data, per), i = 0; i < source.length; i++) {
      var r = source[i];
      if (!(Params.kind === "people" && r.channelType !== "直销队伍") && !(Params.channelType && r.channelType !== Params.channelType)) {
        var name = Params.kind === "people" ? r.staffName : r.microChannelName || r.channel, code = Params.kind === "people" ? r.staffId : r.channelCode;
        if (!((String(name) + " " + String(code)).toLowerCase().indexOf(q) < 0)) {
          var key = JSON.stringify([r.gridId, code, r.channelType]);
          if (!(pi === 2 && !groups[key])) {
            groups[key] || (groups[key] = { key: key, name: name, code: code, role: Params.kind === "people" ? r.staffRole : r.channelType, branchId: r.branchId, gridId: r.gridId, statDate:r.statDate,dailyStatDate:r.dailyStatDate,dailyStatHour:r.dailyStatHour,values: [] });
            for (var g = groups[key], m = null, j = 0; j < g.values.length; j++) g.values[j].productId === r.productId && (m = g.values[j]);
            if (!m) {
              var p = _wss8(r.productId);
              m = { productId: p.productId, productName: p.productName, unit: p.unit, day: null, month: null, previous: null }, g.values.push(m);
            }
            m[per] = r.production===null?null:(m[per] === null ? 0 : m[per]) + r.production;
          }
        }
      }
    }
    var staffGoals = Params.kind === "people" && Object.keys(groups).length ? _wss18() : {}, currentDate = /* @__PURE__ */ new Date(data.statDate + "T00:00:00Z"), days = currentDate.getUTCDate(), previousDays = Math.min(days, new Date(Date.UTC(currentDate.getUTCFullYear(), currentDate.getUTCMonth(), 0)).getUTCDate());
    for (var key in groups) if (Object.prototype.hasOwnProperty.call(groups, key)) {
      currentDate=new Date(groups[key].statDate+'T00:00:00Z');days=currentDate.getUTCDate();previousDays=Math.min(days,new Date(Date.UTC(currentDate.getUTCFullYear(),currentDate.getUTCMonth(),0)).getUTCDate());
      for (var mi = 0; mi < groups[key].values.length; mi++) {
        var metric = groups[key].values[mi], goalKey = JSON.stringify([_wss0(groups[key].role), metric.productId]), staffGoal = Object.prototype.hasOwnProperty.call(staffGoals, goalKey) ? staffGoals[goalKey] : null;
        metric.monthBaseTarget = staffGoal ? staffGoal.base : null, metric.monthChallengeTarget = staffGoal ? staffGoal.challenge : null, metric.monthTarget = _wss0(groups[key].role) === "装维随销" ? metric.monthChallengeTarget : metric.monthBaseTarget, metric.monthAverage = metric.month === null ? null : metric.month / days, metric.previousAverage = metric.previous === null ? null : metric.previous / previousDays, metric.changeValue = metric.monthAverage === null || metric.previousAverage === null ? null : metric.monthAverage - metric.previousAverage, metric.changeRate = metric.changeValue === null || metric.previousAverage === 0 ? null : metric.changeValue / metric.previousAverage * 100;
      }
      result2.push(groups[key]);
    }
    return _wss20(result2, data), _wss35({ results: result2, statDate: data.statDate, dailyStatDate: data.dailyStatDate, dailyStatHour: data.dailyStatHour },data);
  }

function _wss22(query, args, order) {
    for (var result2 = [], size2 = 1e3, offset2 = 0; ; offset2 += size2) {
      var page2 = _wss3(query + " ORDER BY " + order + " LIMIT " + size2 + " OFFSET " + offset2, args, true);
      if (page2.length > size2) throw new Error("SQL分页未生效，请检查网关SQL配置");
      if (result2 = result2.concat(page2), page2.length < size2) return result2;
      if (offset2 >= 999e3) throw new Error("聚合结果超过100万条，请缩小查询范围");
    }
  }

function _wss23(table, key) {
    return "(SELECT d.* FROM " + table + " d INNER JOIN (SELECT " + key + ",MAX(id) AS latest_id FROM " + table + " GROUP BY " + key + ") newest ON d.id=newest.latest_id)";
  }

function _wss24(args, data, alias) {
    var ids = _wss1(Params.gridIds || "[]"), allowed = {}, terms = [];
    if (Object.prototype.toString.call(ids) !== "[object Array]" || ids.length > 2e3) throw new Error("gridIds须为不超过2000项的数组");
    for (var i = 0; i < data.organization.grids.length; i++) allowed[data.organization.grids[i].gridId] = true;
    for (i = 0; i < ids.length; i++) {
      if (!Object.prototype.hasOwnProperty.call(allowed, ids[i])) throw new Error("无权访问该网格");
      var parts = ids[i].split("::");
      args["selectedBranch" + i] = parts[0], args["selectedGrid" + i] = parts.slice(1).join("::"), terms.push("(" + alias + (alias === "d" ? ".branch" : ".branch_company") + "=#{selectedBranch" + i + "} AND " + alias + (alias === "d" ? ".grid" : ".grid_name") + "=#{selectedGrid" + i + "})");
    }
    return terms.length ? " AND (" + terms.join(" OR ") + ")" : "";
  }

function _wss25() {
    return "SELECT '' AS branchId,'' AS gridId,'' AS productName,'' AS period,'' AS channelType,0 AS production,0 AS invalidCount,'' AS staffId,'' AS staffName,'' AS staffRole,'' AS channel,'' AS channelCode,'' AS star,'' AS microChannelName,'' AS serviceProvider,NULL AS staffCount WHERE 1=0";
  }

function _wss26(p) {
    var names = [p.productName, p.productId];
    return p.productId === "homeBroadband" && names.push("手宽归档"), p.productId === "plan119" && (names = names.concat(["129+高套", "119+套餐"])), names.map(function(name) {
      return "'" + name + "'";
    }).join(",");
  }

function _wss27(o, a, c, s, f) {
    if (f === void 0) {
      var N = s || (a && Params.funCode === "wgsc_fetchChangeAlerts" ? ["mon", "last_mon"] : a && Params.funCode === "wgsc_searchCapacity" ? ["mon", "last_mon", "day"] : a && ["wgsc_fetchAlerts", "wgsc_fetchChannelOptions"].indexOf(Params.funCode) >= 0 ? [Params.period === "day" ? "day" : "mon"] : ["mon", "week", "last_mon", "day"]), l = N.filter(function(n) {
        return n !== "day";
      }), u = [];
      return l.length && o.statDate && u.push(_wss27(o, a, c, l, false)), N.indexOf("day") >= 0 && o.dailyStatDate && u.push(_wss27(o, a, c, [], true)), u.length ? u.join(" UNION ALL ") : _wss25();
    }
    c.cutoff = o.statDate, c.dailyCutoff = o.dailyStamp;
    var A = " WHERE " + (f ? "(" + _wss15("c.stat_date") + ")=#{dailyCutoff}" : "c.stat_date=#{cutoff}") + _wss13("c.branch_company", "c.grid_name", c);
    a && (A += _wss24(c, o, "c")), f || (A += " AND c.prod_period_type IN (" + s.map(function(n) {
      return "'" + n + "'";
    }).join(",") + ")");
    var t = _wss0(Params.channelType), r = ["三星+渠道", "直销队伍", "末梢渠道", "营业厅"];
    if (t === "3星+渠道" && (t = "三星+渠道"), t === "全部类型" && (t = ""), t && r.indexOf(t) < 0) throw new Error("生产类型无效");
    a && t && (r = [t]), a && Params.funCode === "wgsc_searchCapacity" && Params.kind === "people" && (r = r.filter(function(n) {
      return n === "直销队伍";
    })), a && Params.funCode === "wgsc_searchCapacity" && Params.kind === "channels" && (r = r.filter(function(n) {
      return n !== "直销队伍";
    })), a && Params.funCode === "wgsc_searchCapacity" && Params.kind === "channels" && !t && (r = r.filter(function(n) {
      return n !== "营业厅";
    }));
    var E = a && Params.productId ? [_wss8(Params.productId)] : _wssProducts;
    a && Params.productId && (A += " AND c.product_name IN (" + _wss26(E[0]) + ")");
    for (var I = E.map(function(n) {
      return "SELECT '" + n.productId + "' AS productId,'" + n.productName + "' AS productName";
    }).join(" UNION ALL "), L = (f ? ["day"] : s).map(function(n) {
      return "SELECT '" + n + "' AS period";
    }).join(" UNION ALL "), S = [], i = 0; i < r.length; i++) {
      var p = r[i], e = p === "三星+渠道" || p === "营业厅", d = p === "末梢渠道", D = f ? e ? _wssTables.channelDay : _wssTables.staffDay : e ? _wssTables.channel : _wssTables.staffCapacity, y = e ? _wssTables.channelInfo : d ? _wssTables.terminal : _wssTables.staff, h = e ? "chn_code" : "staff_no", _ = e ? "channel_code" : "staff_no", m = " WHERE 1=1" + _wss13("d.branch", "d.grid", c);
      a && (m += _wss24(c, o, "d")), e ? m += p === "营业厅" ? " AND d.star_level='营业厅'" : " AND d.star_level='三星+'" : m += " AND NOT EXISTS (SELECT 1 FROM " + (d ? _wssTables.staff : _wssTables.terminal) + " conflict WHERE conflict.staff_no=d.staff_no)";
      var O = e ? "d.chn_code" : d ? "JSON_ARRAY(d.agent,d.chn_name)" : "d.staff_no";
      if (a && Params.funCode === "wgsc_searchCapacity") {
        if (c.searchQuery = _wss0(Params.query).toLowerCase(), !c.searchQuery || c.searchQuery.length > 100 || ["people", "channels"].indexOf(Params.kind) < 0) throw new Error("查询参数无效");
        var P = e || d ? "d.chn_name" : "d.staff_name";
        m += " AND LOCATE(#{searchQuery},LOWER(CONCAT(COALESCE(" + P + ",''),' ',COALESCE(" + O + ",''))))>0";
      }
      var source=_wss30(o,e?'channel':'staff'), bind=(f?'daily':'month')+(e?'Channel':'Staff');
      c[bind]=f?source.dailyStamp:source.statDate;
      var b = "c." + _ + "=d." + h + " AND c.branch_company=d.branch AND c.grid_name=d.grid", v = A.replace(/#\{(?:dailyCutoff|cutoff)\}/g,'#{'+bind+'}');
      Params.funCode === "wgsc_searchCapacity" && (v += " AND EXISTS (SELECT 1 FROM " + _wss23(y, h) + " d" + m + " AND " + b + ")");
      var T = "SELECT c.branch_company,c.grid_name,c." + _ + " AS identity,c.product_name," + (f ? "'day'" : "c.prod_period_type") + " AS period,SUM(c.capacity) AS production,SUM(CASE WHEN c.capacity IS NULL OR c.capacity<0 THEN 1 ELSE 0 END) AS invalidCount,MIN(c.channel_name) AS channel FROM " + D + " c" + v + " GROUP BY c.branch_company,c.grid_name,c." + _ + ",c.product_name" + (f ? "" : ",c.prod_period_type"), C = "d.branch AS branchId,CONCAT(d.branch,'::',d.grid) AS gridId,p.productName,v.period,'" + p + "' AS channelType,SUM(COALESCE(m.production,0)) AS production,SUM(COALESCE(m.invalidCount,0)) AS invalidCount,";
      a ? C += (e || d ? "''" : "MAX(d.staff_no)") + " AS staffId," + (e || d ? "''" : "MAX(d.staff_name)") + " AS staffName," + (e || d ? "''" : "MAX(d.team_type)") + " AS staffRole," + (e || d ? "MAX(d.chn_name)" : "COALESCE(MIN(m.channel),'')") + " AS channel," + (e ? "MAX(d.chn_code)" : "''") + " AS channelCode," + (e ? "MAX(d.star)" : "''") + " AS star," + (d ? "MAX(d.chn_name)" : "''") + " AS microChannelName," + (d ? "MAX(d.agent)" : "''") + " AS serviceProvider," + (e ? "NULL" : "COUNT(DISTINCT d.staff_no)") + " AS staffCount" : C += "'' AS staffId,'' AS staffName,'' AS staffRole,'' AS channel,'' AS channelCode,'' AS star,'' AS microChannelName,'' AS serviceProvider,NULL AS staffCount";
      var R = "(m.product_name=p.productName OR m.product_name=p.productId OR (p.productId='homeBroadband' AND m.product_name='手宽归档') OR (p.productId='plan119' AND m.product_name IN ('129+高套','119+套餐')))";
      if(!(f?source.dailyStatDate:source.statDate))C=C.replace('SUM(COALESCE(m.production,0)) AS production','NULL AS production');
      S.push("SELECT " + C + " FROM " + _wss23(y, h) + " d CROSS JOIN (" + I + ") p CROSS JOIN (" + L + ") v LEFT JOIN (" + T + ") m ON m.identity=d." + h + " AND m.branch_company=d.branch AND m.grid_name=d.grid AND m.period=v.period AND " + R + m + " GROUP BY d.branch,d.grid,p.productName,v.period" + (a ? "," + O : ""));
    }
    return S.length ? S.join(" UNION ALL ") : _wss25();
  }

function _wss28(r, statDate) {
    if (Number(r.invalidCount) > 0) throw new Error("产能包含空值或负数，不能作为零聚合，请修正源数据");
    var star = String(r.star || "").match(/([0-9三四五])\s*星/), stars = { 三: 3, 四: 4, 五: 5 }, out = { branchId: r.branchId, gridId: r.gridId, productId: _wss8(r.productName).productId, period: r.period, production: r.production===null?null:_wss4(r.production), channelType: r.channelType, staffId: r.staffId || "", staffName: r.staffName || "", staffRole: r.staffRole || "", channel: r.channel || "", channelCode: r.channelType === "末梢渠道" ? "tail:" + JSON.stringify([r.serviceProvider || "", r.microChannelName || ""]) : r.channelCode || "", channelStar: star ? stars[star[1]] || Number(star[1]) : null, microChannelName: r.microChannelName || "", serviceProvider: r.serviceProvider || "", staffCount: r.staffCount === null ? null : Number(r.staffCount) };
    if (r.monthProduction !== void 0) {
      var d = /* @__PURE__ */ new Date(statDate + "T00:00:00Z"), days = d.getUTCDate(), previousDays = Math.min(days, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 0)).getUTCDate());
      out.monthAverage = r.monthProduction === null ? null : Number(r.monthProduction) / days, out.previousAverage = r.previousProduction === null ? null : Number(r.previousProduction) / previousDays;
    }
    return out;
  }

function _wss29(table) {
    var args = {}, rows = _wss3("SELECT MAX(stat_date) AS stat_date FROM " + table + " WHERE prod_period_type='mon'" + _wss13('branch_company','grid_name',args),args,true);
    return rows[0] && rows[0].stat_date ? _wss7(rows[0].stat_date) : '';
  }

function _wss30(data, kind) {
    var batch = data.sourceBatches[kind];
    return {statDate:data.sourceDates[kind],dailyStatDate:batch.date,dailyStatHour:batch.hour,dailyStamp:batch.stamp};
  }

function _wss31(data, clock) {
    data.statDate=clock.statDate; data.dailyStatDate=clock.dailyStatDate;
    data.dailyStatHour=clock.dailyStatHour; data.dailyStamp=clock.dailyStamp;
    return data;
  }

function _wss32(data) {
    var s=data.sourceDates, b=data.sourceBatches;
    data.dateLabel=s.staff===s.channel ? s.staff||'暂无' : '工号 '+(s.staff||'暂无')+' · 渠道 '+(s.channel||'暂无');
    data.dailyDateLabel=b.staff.stamp===b.channel.stamp ? b.staff.date+(b.staff.hour?' '+b.staff.hour+':00':'') :
      '工号 '+(b.staff.date||'暂无')+(b.staff.hour?' '+b.staff.hour+':00':'')+' · 渠道 '+(b.channel.date||'暂无')+(b.channel.hour?' '+b.channel.hour+':00':'');
  }

function _wss33(data, monthlyOnly) {
    var a=_wss30(data,'staff'), b=_wss30(data,'channel');
    function shared(daily) {
      var av=daily?a.dailyStamp:a.statDate, bv=daily?b.dailyStamp:b.statDate;
      if(!av||!bv)return '';
      if(av===bv)return av;
      var args={},c=daily?_wss15('c.stat_date'):'c.stat_date',s=daily?_wss15('s.stat_date'):'s.stat_date';
      var rows=_wss3('SELECT MAX('+c+') AS stat_date FROM '+(daily?_wssTables.channelDay:_wssTables.channel)+
        ' c WHERE 1=1'+(daily?'':" AND c.prod_period_type='mon'")+_wss13('c.branch_company','c.grid_name',args)+
        ' AND EXISTS (SELECT 1 FROM '+(daily?_wssTables.staffDay:_wssTables.staffCapacity)+' s WHERE '+s+'='+c+
        (daily?'':" AND s.prod_period_type='mon'")+_wss13('s.branch_company','s.grid_name',args)+')',args,true);
      return rows[0]&&rows[0].stat_date ? (daily?_wss0(rows[0].stat_date):_wss7(rows[0].stat_date)) : '';
    }
    var month=shared(false),stamp=monthlyOnly?'':shared(true);
    return {statDate:month,dailyStamp:stamp,dailyStatDate:stamp?_wss7(stamp.slice(0,8)):'',dailyStatHour:stamp.length===10?stamp.slice(8):''};
  }

function _wss34(monthlyOnly) {
    var empty={date:'',hour:'',stamp:''};
    var data={sourceDates:{staff:_wss29(_wssTables.staffCapacity),channel:_wss29(_wssTables.channel)},
      sourceBatches:{staff:monthlyOnly?empty:_wss16(_wssTables.staffDay),channel:monthlyOnly?empty:_wss16(_wssTables.channelDay)},
      organization:{cityName:'中山市',branches:[],grids:[]},products:_wssProducts,rows:[],dailyRows:[],periodRows:[],missingCapacityIsZero:true};
    var kind=Params.kind==='people'||Params.team==='people'||Params.team==='tail'?'staff':'channel';
    _wss31(data,_wss30(data,kind));
    if(!data.statDate)data.statDate=data.sourceDates.staff||data.sourceDates.channel;
    if(!data.dailyStatDate){var other=_wss30(data,kind==='staff'?'channel':'staff');data.dailyStatDate=other.dailyStatDate;data.dailyStatHour=other.dailyStatHour;data.dailyStamp=other.dailyStamp;}
    _wss32(data);
    if(Params.kind==='people'||Params.team==='people'||Params.team==='tail'||Params.team==='stars'||Params.team==='halls'){
      _wss31(data,_wss30(data,kind));data.dateLabel=data.statDate||'暂无';data.dailyDateLabel=data.dailyStatDate+(data.dailyStatHour?' '+data.dailyStatHour+':00':'');
    }
    var parts=[],args={},dims=[_wssTables.channelInfo,_wssTables.staff,_wssTables.terminal,_wssTables.ownStaff];
    for(var i=0;i<dims.length;i++)parts.push('SELECT DISTINCT branch,grid FROM '+dims[i]+' WHERE 1=1'+_wss13('branch','grid',args));
    var kinds=['staff','channel'];
    for(i=0;i<kinds.length;i++){
      var k=kinds[i],clock=_wss30(data,k);
      if(clock.statDate){args['orgMonth'+k]=clock.statDate;parts.push('SELECT DISTINCT branch_company AS branch,grid_name AS grid FROM '+(k==='staff'?_wssTables.staffCapacity:_wssTables.channel)+' WHERE stat_date=#{orgMonth'+k+"} AND prod_period_type='mon'"+_wss13('branch_company','grid_name',args));}
      if(clock.dailyStatDate){args['orgDay'+k]=clock.dailyStamp;parts.push('SELECT DISTINCT branch_company AS branch,grid_name AS grid FROM '+(k==='staff'?_wssTables.staffDay:_wssTables.channelDay)+' WHERE ('+_wss15('stat_date')+')=#{orgDay'+k+'}'+_wss13('branch_company','grid_name',args));}
    }
    var rows=_wss22('SELECT branch,grid FROM ('+parts.join(' UNION ')+') orgs',args,'branch,grid'),branches={};
    for(i=0;i<rows.length;i++){
      var b=_wss0(rows[i].branch),g=_wss0(rows[i].grid);
      if(!b||!g||/统筹|^(未知|全市|市公司|中山市)$/.test(g)||b===g)continue;
      if(!branches[b]){data.organization.branches.push({branchId:b,branchName:b});branches[b]=true;}
      data.organization.grids.push({branchId:b,gridId:_wss9(b,g),gridName:g});
    }
    return data;
  }

function _wss35(result,data) {
    result.sourceDates=data.sourceDates;result.sourceBatches=data.sourceBatches;
    result.dateLabel=data.dateLabel;result.dailyDateLabel=data.dailyDateLabel;
    return result;
  }

function _wss36() {
    var data = _wss34(), args = {};
    if (!data.statDate && !data.dailyStatDate) return data;
    for (var relation = _wss27(data, true, args), rows = _wss22("SELECT * FROM (" + relation + ") capacity_groups", args, "branchId,gridId,productName,period,channelType,staffId,channelCode,microChannelName,serviceProvider"), i = 0; i < rows.length; i++) {
      var row = _wss28(rows[i], data.statDate), clock=_wss30(data,rows[i].channelType==='三星+渠道'||rows[i].channelType==='营业厅'?'channel':'staff');
      row.statDate=clock.statDate;row.dailyStatDate=clock.dailyStatDate;row.dailyStatHour=clock.dailyStatHour;
      data.periodRows.push(row), row.period === "mon" && data.rows.push(row), row.period === "day" && (row.date = row.dailyStatDate, data.dailyRows.push(row));
    }
    return data;
  }

function _wss37() {
    var r = _wss34(true), a = ["南部分公司", "北部分公司", "城区分公司", "高新分公司", "东部分公司"], y = ["小榄", "火炬开发区", "古镇", "坦洲", "东区", "东升", "石岐区", "三乡", "沙溪", "横栏", "东凤", "西区", "黄圃", "港口", "南头", "三角", "大涌", "南朗", "民众", "板芙", "南区", "阜沙", "五桂山", "神湾", "翠亨新区"];
    return r.organization.branches = r.organization.branches.filter(function(p) {
      return a.indexOf(p.branchId) >= 0;
    }), r.organization.grids = r.organization.grids.filter(function(p) {
      return a.indexOf(p.branchId) >= 0 && y.indexOf(p.gridName) >= 0;
    }), r;
  }

function _wss38() {
    var r = _wss37(), a = { productId: Params.productId || "newNumbers", branchId: _wss0(Params.branchId), gridId: _wss0(Params.gridId), threshold: Params.threshold, declineRate: Params.declineRate, declineValue: Params.declineValue, team: _wss0(Params.team), role: _wss0(Params.role), filter: Params.filter || "all", query: Params.query, managerCode: _wss0(Params.managerCode), relation: _wss0(Params.relation), page: Params.page, pageSize: Params.pageSize };
    if (a.metricMode = _wss0(Params.exportMode) === "1" ? "both" : _wss0(Params.metricMode) || "both", ["low", "change", "both"].indexOf(a.metricMode) < 0) throw new Error("统计类型无效");
    if (_wss8(a.productId), createTeamControlEngine().criteria(a), a.team && ["own", "people", "halls", "stars", "tail"].indexOf(a.team) < 0) throw new Error("队伍类型无效");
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
      return y[_wss9(t2, o)] === true;
    }
    function T(t2, o) {
      return p[_wss9(t2, o)] === true;
    }
    function C(t2, o) {
      var n = {}, c = "SELECT d.* FROM " + _wss23(t2, o) + " d WHERE 1=1" + _wss13("d.branch", "d.grid", n);
      return _wss22(c, n, o).filter(function(m) {
        return F(m.branch, m.grid);
      });
    }
    function J(t2,sourceDate,totalsOnly) {
      sourceDate=sourceDate===undefined?r.sourceDates[t2]:sourceDate;
      if (sourceDate) {
        var o = t2 === "staff" ? "staff_no" : "channel_code", n = { cutoff: sourceDate }, c = "SELECT branch_company,grid_name," + o + " AS code,SUM(CASE WHEN prod_period_type='mon' THEN capacity ELSE 0 END) AS month_capacity,SUM(CASE WHEN prod_period_type='last_mon' THEN capacity ELSE 0 END) AS previous_capacity,SUM(CASE WHEN capacity IS NULL OR capacity<0 THEN 1 ELSE 0 END) AS invalid_count FROM " + (t2 === "staff" ? _wssTables.staffCapacity : _wssTables.channel) + " WHERE stat_date=#{cutoff} AND prod_period_type " + (a.metricMode === "low" ? "='mon'" : "IN ('mon','last_mon')") + " AND product_name IN (" + _wss26(_wss8(a.productId)) + ")" + _wss13("branch_company", "grid_name", n);
        a.branchId && !E && (n.selectedBranch = a.branchId, c += " AND branch_company=#{selectedBranch}"), a.gridId && !E && (n.selectedGrid = a.gridId.split("::").slice(1).join("::"), c += " AND grid_name=#{selectedGrid}");
        for (var m = _wss22(c + " GROUP BY branch_company,grid_name," + o, n, "branch_company,grid_name,code"), l = 0; l < m.length; l++) {
          var i = m[l];
          if ((E ? T : F)(i.branch_company, i.grid_name)) {
            if (Number(i.invalid_count) > 0) throw new Error("产能包含空值或负数，请修正源数据");
            if(totalsOnly){var total=R[t2][_wss0(i.code)]||(R[t2][_wss0(i.code)]={month:0,previous:0});total.month+=_wss4(i.month_capacity);total.previous+=_wss4(i.previous_capacity);continue;}
            var w = JSON.stringify([i.branch_company, i.grid_name, _wss0(i.code)]), K = M[t2][w] || (M[t2][w] = { month: 0, previous: 0 }), Q = R[t2][_wss0(i.code)] || (R[t2][_wss0(i.code)] = { month: 0, previous: 0 });
            K.month += _wss4(i.month_capacity), K.previous += _wss4(i.previous_capacity), Q.month += _wss4(i.month_capacity), Q.previous += _wss4(i.previous_capacity), j[t2 + ":" + _wss0(i.code)] = { branch: i.branch_company, grid: i.grid_name };
          }
        }
      }
    }
    var E = !a.team || a.team === "own";
    (!a.team || a.team === "own" || a.team === "people" || a.team === "tail") && J("staff"), (!a.team || a.team === "own" || a.team === "halls" || a.team === "stars") && J("channel");
    function I(t2, o, n, c, m, l) {
      var i = M[l][JSON.stringify([c, m, _wss0(t2)])] || { month: 0, previous: 0 }, w = _wss8(a.productId);
      return { key: l + ":" + t2, code: _wss0(t2), name: _wss0(o) || _wss0(t2), role: _wss0(n), branchId: c, gridId: _wss9(c, m),statDate:r.sourceDates[l], values: [{ productId: a.productId, productName: w.productName, unit: w.unit, month: r.sourceDates[l]?i.month:null, previous: r.sourceDates[l]?i.previous:null }] };
    }
    var O = !a.team || a.team === "people" || a.team === "tail" ? C(_wssTables.staff, "staff_no") : [], x = !a.team || a.team === "people" || a.team === "tail" ? C(_wssTables.terminal, "staff_no") : [], S = {};
    for (e = 0; e < O.length; e++) S[_wss0(O[e].staff_no)] = true;
    for (e = 0; e < x.length; e++) S[_wss0(x[e].staff_no)] && (S[_wss0(x[e].staff_no)] = 2);
    if (!a.team || a.team === "people") for (e = 0; e < O.length; e++) {
      var b = O[e];
      S[_wss0(b.staff_no)] !== 2 && g.push(I(b.staff_no, b.staff_name, b.team_type, b.branch, b.grid, "staff"));
    }
    if (!a.team || a.team === "tail") {
      var U = {};
      for (e = 0; e < x.length; e++) {
        var d = x[e];
        if (!S[_wss0(d.staff_no)]) {
          var H = JSON.stringify([d.branch, d.grid, _wss0(d.agent), _wss0(d.chn_name)]), u = U[H], z = I(d.staff_no, d.chn_name, "末梢渠道", d.branch, d.grid, "staff");
          u || (u = U[H] = z, u.key = "tail:" + H, u.code = "tail:" + JSON.stringify([_wss0(d.agent), _wss0(d.chn_name)]), u.values[0].month = u.statDate?0:null, u.values[0].previous = u.statDate?0:null, g.push(u), z = I(d.staff_no, d.chn_name, "末梢渠道", d.branch, d.grid, "staff")); if(u.statDate){u.values[0].month += z.values[0].month;u.values[0].previous += z.values[0].previous;}
        }
      }
    }
    var B = !a.team || E || a.team === "stars" || a.team === "halls" ? C(_wssTables.channelInfo, "chn_code") : [], G = {};
    for (e = 0; e < B.length; e++) {
      var s = B[e];
      G[_wss0(s.chn_code)] = { branch: s.branch, grid: s.grid }, (!a.team || a.team === "halls") && s.star_level === "营业厅" && g.push(I(s.chn_code, s.chn_name, "营业厅", s.branch, s.grid, "channel")), (!a.team || a.team === "stars") && s.star_level === "三星+" && g.push(I(s.chn_code, s.chn_name, "三星+渠道", s.branch, s.grid, "channel"));
    }
    if (E) {
      var ownClock=_wss33(r,true);
      if(r.sourceDates.staff!==r.sourceDates.channel){R={staff:{},channel:{}};J('staff',ownClock.statDate,true);J('channel',ownClock.statDate,true);}
      var t = function(o, n, c) {
        c = _wss0(c);
        var m = n + ":" + c;
        if (!(!o.statDate || !c || o.seen[m])) {
          o.seen[m] = true;
          var l = R[n][c];
          l && (o.values[0].month += l.month, o.values[0].previous += l.previous);
        }
      }, k = t, _ = C(_wssTables.ownStaff, "staff_no"), P = {}, D = {}, q = [];
      for (e = 0; e < _.length; e++) {
        var N = _[e], h = I(N.staff_no, N.staff_name, N.team, N.branch, N.grid, "staff");
        h.isOwn = true, h.statDate=ownClock.statDate,h.key = "own:" + h.code, h.values[0].month = h.statDate?0:null, h.values[0].previous = h.statDate?0:null, h.seen = {}, P[h.code] = h, D["manager" + e] = h.code, q.push("#{manager" + e + "}"), g.push(h);
      }
      for (e = 0; e < _.length; e++) t(P[_wss0(_[e].staff_no)], "staff", _[e].staff_no);
      if (q.length) {
        var f = _wss22("SELECT manager_no,staff_no,branch_company,grid_name FROM " + _wssTables.selfTeam + " WHERE manager_no IN (" + q.join(",") + ")" + _wss13("branch_company", "grid_name", D), D, "manager_no,staff_no");
        for (e = 0; e < f.length; e++) T(f[e].branch_company, f[e].grid_name) && t(P[_wss0(f[e].manager_no)], "staff", f[e].staff_no);
        for (f = _wss22("SELECT manager_no,channel_code FROM " + _wssTables.chnManager + " WHERE manager_no IN (" + q.join(",") + ")", D, "manager_no,channel_code"), e = 0; e < f.length; e++) {
          var L = G[_wss0(f[e].channel_code)] || j["channel:" + _wss0(f[e].channel_code)];
          (!L || T(L.branch, L.grid)) && t(P[_wss0(f[e].manager_no)], "channel", f[e].channel_code);
        }
      }
      for (e = 0; e < _.length; e++) delete P[_wss0(_[e].staff_no)].seen;
    }
    if (a.managerCode) {
      var V = g.filter(function(t2) {
        return t2.isOwn && t2.code === a.managerCode;
      })[0];
      if (!V) throw new Error("无权查看该网格经理");
      var A = { query: Params.query, kind: Params.kind, gridIds: Params.gridIds, productId: Params.productId };
      try {
        Params.query = a.managerCode, Params.productId = a.productId, Params.kind = "own", Params.gridIds = JSON.stringify(Object.keys(y));
        var Y = _wss19(r).filter(function(t2) {
          return t2.code === a.managerCode;
        });
        V.children = Y.length ? Y[0].children : [];
      } finally {
        Params.query = A.query, Params.kind = A.kind, Params.gridIds = A.gridIds, Params.productId = A.productId;
      }
    }
    if(a.team==='own')_wss31(r,ownClock);
    if(a.team)r.dateLabel=(a.team==='own'?r.statDate:r.sourceDates[a.team==='people'||a.team==='tail'?'staff':'channel'])||'暂无';
    if (_wss0(Params.exportMode) === "1") {
      var t = function(o) {
        return a.filter = o, createTeamControlEngine().build(g, a, { statDate: r.statDate, organization: r.organization, exportAll: true }).items.map(function(n) {
          return { code: n.code, name: n.name, role: n.role, team: n.team, branchId: n.branchId, gridId: n.gridId,statDate:n.statDate, metric: n.metric };
        });
      }, aa = t;
      if (a.managerCode) throw new Error("请返回队伍列表导出低产与异动明细");
      var W = { statDate: r.statDate, criteria: createTeamControlEngine().criteria(a) }, $ = a.filter;
      return a.page = 1, a.pageSize = 100, W.low = t("low"), W.change = t("change"), _wss35(W,r);
    }
    var v = createTeamControlEngine().build(g, a, { statDate: r.statDate, organization: r.organization });
    if (v.hasManager = !!(v.manager && v.manager.code), a.team && a.team !== "own" && v.items.length) {
      var X = Params.kind;
      try {
        Params.kind = a.team === "people" ? "people" : "channels", _wss20(v.items, r);
      } finally {
        Params.kind = X;
      }
    }
    return _wss35(v,r);
  }
function _wssRun(){
if (typeof Params == "undefined" || !Params || !Params.funCode) {
    JsResult.result = JSON.stringify({ result: { retCode: "0", retMsg: "速查网关就绪", data: { ready: true } } });
    return;
  }
if(Params.funCode==='wgsc_searchHealth'){JsResult.result=JSON.stringify({result:{retCode:'0',retMsg:'SEARCH_FLAT_20261204A',data:{ready:true,apiVersion:'SEARCH_FLAT_20261204A',layout:'top-level-functions'}}});return;}
_wssUser=null;
try {
    if (["wgsc_searchCapacity", "wgsc_teamControl", "wgsc_teamControlMeta"].indexOf(Params.funCode) < 0) throw new Error("非法调用");
    if (_wssUser = _wss12(), Params.funCode === "wgsc_teamControlMeta") {
      var meta = _wss37();
      JsResult.result = JSON.stringify({ result: { retCode: "0", retMsg: "成功", data: _wss35({ statDate: meta.statDate, organization: meta.organization },meta) } });
      return;
    }
    if (Params.funCode === "wgsc_teamControl") {
      JsResult.result = JSON.stringify({ result: { retCode: "0", retMsg: "成功", data: _wss38() } });
      return;
    }
    var result = _wss21(), page = Number(Params.page || 1), size = Number(Params.pageSize || 200);
    if (!isFinite(page) || page < 1 || Math.floor(page) !== page || !isFinite(size) || size < 1 || size > 1e3 || Math.floor(size) !== size) throw new Error("分页参数无效");
    var total = result.results.length, offset = (page - 1) * size;
    result.results = result.results.slice(offset, offset + size), result.pagination = { page: page, pageSize: size, total: total, hasMore: offset + size < total }, JsResult.result = JSON.stringify({ result: { retCode: "0", retMsg: "成功", data: result } });
  } catch (e) {
    JsResult.result = JSON.stringify({ result: { retCode: String(e.message).indexOf("00008:") === 0 ? "00008" : "1", retMsg: String(e.message).indexOf('00008:')===0||e.message==='非法调用'?e.message:'查询网关['+_wssPhase+']：'+(e.message||'执行失败'), data: null } });
  }
}
try{_wssRun();}catch(_wssFatalError){JsResult.result=JSON.stringify({result:{retCode:'1',retMsg:'SEARCH_FLAT_20261204A['+_wssPhase+']：'+String(_wssFatalError.message||_wssFatalError),data:null}});}
