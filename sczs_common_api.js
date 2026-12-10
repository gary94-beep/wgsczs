// ========== 网格生产助手 - 通用接口网关 ==========
function init() {
    /**
     * 构造接口统一返回JSON字符串
     */
    function createRes(code, retMsg, data) {
        return JSON.stringify({
            result: {
                retCode: code,
                retMsg: retMsg,
                data: data !== undefined ? data : null
            }
        });
    }

    // 安全校验：funCode 只能包含字母、数字、下划线
    var regex = /^[a-zA-Z0-9_]{1,30}$/;
    if (!regex.test(Params.funCode)) {
        JsResult.result = createRes("99", "非法调用");
        return;
    }

    /**
     * 循环最多3次尝试解析JSON字符串
     */
    function parseMaybeJson(value) {
        var current = value;
        for (var i = 0; i < 3; i++) {
            if (typeof current !== 'string') return current;
            var text = current.replace(/^\s+|\s+$/g, '');
            if (!text) return current;
            try {
                current = JSON.parse(text);
            } catch (e) {
                return current;
            }
        }
        return current;
    }

    /**
     * 深度遍历对象，按key名称数组优先查找取值
     */
    function findValue(source, names) {
        var stack = [parseMaybeJson(source)];
        for (var i = 0; i < stack.length; i++) {
            var item = parseMaybeJson(stack[i]);
            if (!item || typeof item !== 'object') continue;
            for (var n = 0; n < names.length; n++) {
                var key = names[n];
                if (item[key] !== undefined && item[key] !== null && item[key] !== '') {
                    return item[key];
                }
            }
            for (var prop in item) {
                if (Object.prototype.hasOwnProperty.call(item, prop)) {
                    stack.push(item[prop]);
                }
            }
        }
        return '';
    }

    /**
     * 手机号标准化清洗
     */
    function normalizeMobile(value) {
        var text = String(value || '').replace(/^\s+|\s+$/g, '').replace(/^['"]+|['"]+$/g, '').replace(/\s/g, '');
        var match = text.match(/1\d{10}/);
        return match ? match[0] : text;
    }

    /**
     * 解析redis返回结果
     */
    function extractRedisValue(redisRes) {
        var parsed = parseMaybeJson(redisRes);
        var data = parseMaybeJson(parsed && parsed.data !== undefined ? parsed.data : parsed);
        if (data && data.value !== undefined) return parseMaybeJson(data.value);
        if (parsed && parsed.value !== undefined) return parseMaybeJson(parsed.value);
        return data;
    }

    /**
     * 通过登录token获取清洗后的手机号
     */
    function getMobileFromToken(loginToken) {
        var raw = CustomizeUtil.getMobile(loginToken);
        return normalizeMobile(findValue(raw, ['mobile', 'phone', 'userphone', 'userPhone', 'mobileno']));
    }

    // 白名单：登录前必须免 token 的接口
    var authWhiteList = [
        'wgsc_fetchPermission',
        'wgsc_getMobileByToken',
        'wgsc_test'
    ];

    // 鉴权拦截器
    if (authWhiteList.indexOf(Params.funCode) === -1) {
        var authToken = String(Params.token || '').trim();
        if (!authToken) {
            JsResult.result = createRes('00008', 'token过期或token不能为空');
            return;
        }
        try {
            var redisRaw = CustomizeUtil.redisGet({ key: authToken });
            var redisValue = extractRedisValue(redisRaw);
            if (!redisValue) {
                JsResult.result = createRes('00008', 'token过期或token不能为空');
                return;
            }
            var authPhone = normalizeMobile(findValue(redisValue, ['userphone', 'phone', 'mobile', 'userPhone', 'mobileno']));
            if (!/^1\d{10}$/.test(authPhone)) {
                authPhone = getMobileFromToken(authToken);
            }
            if (!/^1\d{10}$/.test(authPhone)) {
                JsResult.result = createRes('00008', 'token未解析到完整手机号');
                return;
            }
            Params.phone = authPhone;
        } catch (e) {
            JsResult.result = createRes('00008', '身份校验异常: ' + e.message);
            return;
        }
    }

    /* ==================================
       通用业务方法区
       ================================== */

    /**
     * 登录前权限查询
     */
    function wgsc_fetchPermission() {
        var phone = String(Params.phone || '').trim();
        if (!phone) {
            JsResult.result = createRes('1', '手机号不能为空');
            return;
        }
        if (!/^1\d{10}$/.test(phone)) {
            JsResult.result = createRes('1', '手机号格式错误，收到: ' + phone);
            return;
        }
        var sql = "SELECT name, phone, role, branch, grid, super_admin FROM app_open_api_c003_wgsc_permission_1 WHERE phone = #{phone} AND enabled=1";
        var res = JSON.parse(CustomizeUtil.abilitySql(sql, { phone: phone }));
        if (!res.data || !res.data.results || res.data.results.length === 0) {
            JsResult.result = createRes('0', '该手机号暂无使用权限', null);
            return;
        }
        var permission = res.data.results[0];
        permission.role = { '1': 'city', '2': 'branch', '3': 'grid', '4': 'installer' }[String(permission.role)];
        if (['city', 'branch', 'grid','installer'].indexOf(permission.role) < 0 || (['branch','grid'].indexOf(permission.role)>=0 && !permission.branch) || (permission.role === 'grid' && !permission.grid) || (permission.role==='installer' && (!String(permission.name||'').trim() || permission.grid&&!permission.branch))) {
            JsResult.result = createRes('1', '权限记录缺少角色或组织范围');
            return;
        }
        JsResult.result = createRes('0', '成功', {
            name: permission.name,
            phone: permission.phone,
            role: permission.role,
            branchId: permission.role === 'city' ? '' : permission.branch,
            branchName: permission.branch || '',
            gridId: ['grid','installer'].indexOf(permission.role)>=0 && permission.grid ? permission.branch + '::' + permission.grid : '',
            gridName: permission.grid || '',
            cityName: '中山市',
            isSuperAdmin: permission.role!=='installer' && Number(permission.super_admin) === 1
        });
    }

    /**
     * 通过一键登录 token 换取完整手机号
     */
    function wgsc_getMobileByToken() {
        var loginToken = String(Params.token || '').trim();
        if (!loginToken) {
            JsResult.result = createRes('1', '一键登录token不能为空');
            return;
        }
        var raw = CustomizeUtil.getMobile(loginToken);
        var mobile = normalizeMobile(findValue(raw, ['mobile', 'phone', 'userphone', 'userPhone', 'mobileno']));
        if (!/^1\d{10}$/.test(mobile)) {
            JsResult.result = createRes('1', 'token未换取到完整手机号');
            return;
        }
        JsResult.result = createRes('0', '成功', {
            mobile: mobile
        });
    }

    /**
     * 测试接口
     */
    function wgsc_test() {
    }

    // 使用日志：所有已授权账号可记录，只有超级管理员可查询导出。
    var usageTable = 'app_open_api_c001_wgsc_usage_log_1';
    var usageModules = ['登录','工作台','数据导入','宽带一号工程','宽带攻坚调度','队伍盯控','产能速查','生产总览','校园生产管理','经典话术','低产预警','上门配餐','装维薪酬'];
    function usageSql(query, args, reading) {
        var res = parseMaybeJson(CustomizeUtil.abilitySql(query, args || {}));
        if (!res || typeof res !== 'object') throw new Error('日志数据库返回异常');
        if (res.retCode !== undefined && String(res.retCode) !== '0') throw new Error('日志数据库执行失败');
        if (res.code !== undefined && ['0','200'].indexOf(String(res.code)) < 0) throw new Error('日志数据库执行失败');
        if (!reading) return res;
        var data = parseMaybeJson(res.data);
        if (!data || Object.prototype.toString.call(data.results) !== '[object Array]') throw new Error('日志数据库查询失败');
        return data.results;
    }
    function usageUser() {
        // authPhone来自上方token校验；绝不使用客户端提交的手机号、姓名、管理员标志。
        var rows = usageSql('SELECT name,phone,role,branch,grid,super_admin FROM app_open_api_c003_wgsc_permission_1 WHERE phone=#{phone} AND enabled=1 ORDER BY id DESC LIMIT 1', {phone:authPhone}, true);
        if (!rows.length) throw new Error('当前账号无使用权限');
        return rows[0];
    }
    function wgsc_recordUsage() {
        var user = usageUser(), events = parseMaybeJson(Params.events);
        if (Object.prototype.toString.call(events) !== '[object Array]' || !events.length || events.length > 20) throw new Error('日志事件须为1至20条');
        var parts = [], args = {phone:authPhone,name:String(user.name || '')};
        for (var i=0;i<events.length;i++) {
            var event = events[i] || {}, action = String(event.action_type || ''), moduleName = String(event.module_name || '');
            if (['登录','打开应用','进入模块','导出'].indexOf(action) < 0 || usageModules.indexOf(moduleName) < 0) throw new Error('日志操作类型或模块无效');
            if ((action === '登录' && moduleName !== '登录') || (action === '打开应用' && moduleName !== '工作台')) throw new Error('日志操作与模块不匹配');
            args['a'+i]=action;args['m'+i]=moduleName;
            parts.push('(#{phone},#{name},#{a'+i+'},#{m'+i+'},DATE_ADD(UTC_TIMESTAMP(),INTERVAL 8 HOUR))');
        }
        // id沿用平台自增主键，避免MAX(id)+1的并发冲突。
        usageSql('INSERT INTO '+usageTable+' (user_phone,user_name,action_type,module_name,action_time) VALUES '+parts.join(','),args,false);
        JsResult.result=createRes('0','成功',{recorded:events.length});
    }
    function usageDate(value) {
        var s=String(value || ''),m=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!m) throw new Error('请填写有效日期');
        var time=Date.UTC(Number(m[1]),Number(m[2])-1,Number(m[3]));
        if (new Date(time).toISOString().slice(0,10)!==s || Number(m[1])<2000 || Number(m[1])>2100) throw new Error('日期无效');
        return {text:s,time:time};
    }
    function usageId(value) {
        if (!/^\d+$/.test(String(value)) || Number(value)>2147483647) throw new Error('日志分页参数无效');
        return Number(value);
    }
    function wgsc_exportUsageLogs() {
        var user=usageUser();
        if (String(user.role)==='4' || Number(user.super_admin)!==1) throw new Error('仅超级管理员可导出使用日志');
        var start=usageDate(Params.startDate),end=usageDate(Params.endDate);
        if (end.time<start.time || end.time-start.time>365*86400000) throw new Error('开始日期须不晚于结束日期，单次最多查询366天');
        var phone=String(Params.filterPhone || '').trim();
        if (phone && !/^1\d{10}$/.test(phone)) throw new Error('手机号格式无效');
        var cursor=usageId(Params.cursor===undefined?0:Params.cursor),args={start:start.text+' 00:00:00',end:new Date(end.time+86400000).toISOString().slice(0,10)+' 00:00:00'};
        var where=' WHERE action_time>=#{start} AND action_time<#{end}';
        if (phone) {where+=' AND user_phone=#{filterPhone}';args.filterPhone=phone;}
        var snapshot;
        if (Params.snapshot===undefined || Params.snapshot===null || Params.snapshot==='') {
            var max=usageSql('SELECT COALESCE(MAX(id),0) AS max_id FROM '+usageTable+where,args,true);
            snapshot=usageId(max[0] ? max[0].max_id : 0);
        } else snapshot=usageId(Params.snapshot);
        if (cursor>snapshot) throw new Error('日志分页游标无效');
        args.snapshot=snapshot;where+=' AND id<=#{snapshot}';
        var count=usageSql('SELECT COUNT(*) AS total FROM '+usageTable+where,args,true),total=Number(count[0] ? count[0].total : 0);
        if (!isFinite(total) || total<0 || total>100000) throw new Error('日志超过10万条，请缩小日期或账号范围');
        args.cursor=cursor;
        var rows=usageSql("SELECT id,user_phone,user_name,action_type,module_name,DATE_FORMAT(action_time,'%Y-%m-%d %H:%i:%s') AS action_time FROM "+usageTable+where+' AND id>#{cursor} ORDER BY id ASC LIMIT 501',args,true);
        var more=rows.length>500;if(more)rows=rows.slice(0,500);
        JsResult.result=createRes('0','成功',{rows:rows,total:total,snapshot:snapshot,nextCursor:rows.length?Number(rows[rows.length-1].id):cursor,hasMore:more});
    }

    // 动态安全分发
    try {
        var handlers = { wgsc_fetchPermission: wgsc_fetchPermission, wgsc_getMobileByToken: wgsc_getMobileByToken, wgsc_recordUsage: wgsc_recordUsage, wgsc_exportUsageLogs: wgsc_exportUsageLogs };
        if (!Object.prototype.hasOwnProperty.call(handlers, Params.funCode)) throw new Error('非法调用');
        handlers[Params.funCode]();
    } catch (e) {
        JsResult.result = createRes('00500',
            '执行报错: ' + (e.message || e) +
            ' | 方法: ' + Params.funCode
        );
        return;
    }
}
init();
