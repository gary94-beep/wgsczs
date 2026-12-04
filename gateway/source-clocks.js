function latestMonthly(table) {
    var args = {}, rows = sql("SELECT MAX(stat_date) AS stat_date FROM " + table + " WHERE prod_period_type='mon'" + scope('branch_company','grid_name',args),args,true);
    return rows[0] && rows[0].stat_date ? date(rows[0].stat_date) : '';
  }

function sourceClock(data, kind) {
    var batch = data.sourceBatches[kind];
    return {statDate:data.sourceDates[kind],dailyStatDate:batch.date,dailyStatHour:batch.hour,dailyStamp:batch.stamp};
  }

function applyClock(data, clock) {
    data.statDate=clock.statDate; data.dailyStatDate=clock.dailyStatDate;
    data.dailyStatHour=clock.dailyStatHour; data.dailyStamp=clock.dailyStamp;
    return data;
  }

function sourceLabels(data) {
    var s=data.sourceDates, b=data.sourceBatches;
    data.dateLabel=s.staff===s.channel ? s.staff||'暂无' : '工号 '+(s.staff||'暂无')+' · 渠道 '+(s.channel||'暂无');
    data.dailyDateLabel=b.staff.stamp===b.channel.stamp ? b.staff.date+(b.staff.hour?' '+b.staff.hour+':00':'') :
      '工号 '+(b.staff.date||'暂无')+(b.staff.hour?' '+b.staff.hour+':00':'')+' · 渠道 '+(b.channel.date||'暂无')+(b.channel.hour?' '+b.channel.hour+':00':'');
  }
  // Combined manager totals need an actually shared snapshot, especially across month boundaries.

function alignedClock(data, monthlyOnly) {
    var a=sourceClock(data,'staff'), b=sourceClock(data,'channel');
    function shared(daily) {
      var av=daily?a.dailyStamp:a.statDate, bv=daily?b.dailyStamp:b.statDate;
      if(!av||!bv)return '';
      if(av===bv)return av;
      var args={},c=daily?dailyStamp('c.stat_date'):'c.stat_date',s=daily?dailyStamp('s.stat_date'):'s.stat_date';
      var rows=sql('SELECT MAX('+c+') AS stat_date FROM '+(daily?tables.channelDay:tables.channel)+
        ' c WHERE 1=1'+(daily?'':" AND c.prod_period_type='mon'")+scope('c.branch_company','c.grid_name',args)+
        ' AND EXISTS (SELECT 1 FROM '+(daily?tables.staffDay:tables.staffCapacity)+' s WHERE '+s+'='+c+
        (daily?'':" AND s.prod_period_type='mon'")+scope('s.branch_company','s.grid_name',args)+')',args,true);
      return rows[0]&&rows[0].stat_date ? (daily?text(rows[0].stat_date):date(rows[0].stat_date)) : '';
    }
    var month=shared(false),stamp=monthlyOnly?'':shared(true);
    return {statDate:month,dailyStamp:stamp,dailyStatDate:stamp?date(stamp.slice(0,8)):'',dailyStatHour:stamp.length===10?stamp.slice(8):''};
  }

function metadata(monthlyOnly) {
    var empty={date:'',hour:'',stamp:''};
    var data={sourceDates:{staff:latestMonthly(tables.staffCapacity),channel:latestMonthly(tables.channel)},
      sourceBatches:{staff:monthlyOnly?empty:latestDaily(tables.staffDay),channel:monthlyOnly?empty:latestDaily(tables.channelDay)},
      organization:{cityName:'中山市',branches:[],grids:[]},products:products,rows:[],dailyRows:[],periodRows:[],missingCapacityIsZero:true};
    var kind=Params.kind==='people'||Params.team==='people'||Params.team==='tail'?'staff':'channel';
    applyClock(data,sourceClock(data,kind));
    if(!data.statDate)data.statDate=data.sourceDates.staff||data.sourceDates.channel;
    if(!data.dailyStatDate){var other=sourceClock(data,kind==='staff'?'channel':'staff');data.dailyStatDate=other.dailyStatDate;data.dailyStatHour=other.dailyStatHour;data.dailyStamp=other.dailyStamp;}
    sourceLabels(data);
    if(Params.kind==='people'||Params.team==='people'||Params.team==='tail'||Params.team==='stars'||Params.team==='halls'){
      applyClock(data,sourceClock(data,kind));data.dateLabel=data.statDate||'暂无';data.dailyDateLabel=data.dailyStatDate+(data.dailyStatHour?' '+data.dailyStatHour+':00':'');
    }
    var parts=[],args={},dims=[tables.channelInfo,tables.staff,tables.terminal,tables.ownStaff];
    for(var i=0;i<dims.length;i++)parts.push('SELECT DISTINCT branch,grid FROM '+dims[i]+' WHERE 1=1'+scope('branch','grid',args));
    var kinds=['staff','channel'];
    for(i=0;i<kinds.length;i++){
      var k=kinds[i],clock=sourceClock(data,k);
      if(clock.statDate){args['orgMonth'+k]=clock.statDate;parts.push('SELECT DISTINCT branch_company AS branch,grid_name AS grid FROM '+(k==='staff'?tables.staffCapacity:tables.channel)+' WHERE stat_date=#{orgMonth'+k+"} AND prod_period_type='mon'"+scope('branch_company','grid_name',args));}
      if(clock.dailyStatDate){args['orgDay'+k]=clock.dailyStamp;parts.push('SELECT DISTINCT branch_company AS branch,grid_name AS grid FROM '+(k==='staff'?tables.staffDay:tables.channelDay)+' WHERE ('+dailyStamp('stat_date')+')=#{orgDay'+k+'}'+scope('branch_company','grid_name',args));}
    }
    var rows=pagedSql('SELECT branch,grid FROM ('+parts.join(' UNION ')+') orgs',args,'branch,grid'),branches={};
    for(i=0;i<rows.length;i++){
      var b=text(rows[i].branch),g=text(rows[i].grid);
      if(!b||!g||/统筹|^(未知|全市|市公司|中山市)$/.test(g)||b===g)continue;
      if(!branches[b]){data.organization.branches.push({branchId:b,branchName:b});branches[b]=true;}
      data.organization.grids.push({branchId:b,gridId:gridId(b,g),gridName:g});
    }
    return data;
  }

function dateResult(result,data) {
    result.sourceDates=data.sourceDates;result.sourceBatches=data.sourceBatches;
    result.dateLabel=data.dateLabel;result.dailyDateLabel=data.dailyDateLabel;
    return result;
  }
