<template>
  <div class="app-shell" :class="{'tv-mode':tvSelected,'tv-authenticated':tvActive}" :style="tvShellStyle">
    <TvModeToolbar v-if="tvActive" :stage="stage" :scope="scopeName" :admin="user.isSuperAdmin===true" :fullscreen="fullscreen" :fullscreen-supported="fullscreenSupported" :hint="fullscreenHint" @navigate="navigateTv" @fullscreen="toggleFullscreen" @exit="leaveTv" />
    <main v-if="sessionChecking" class="session-check" role="status"><span class="session-spinner" aria-hidden="true"></span><p>正在验证登录状态…</p></main>
    <main v-else-if="page === 'login'" class="login-page" :class="{'login-desktop':desktopLogin}">
      <header v-if="desktopLogin" class="desktop-login-header">
        <TvBrand/>
        <button v-if="tvSelected" type="button" class="desktop-login-exit" @click="leaveTv">退出电视模式</button>
      </header>
      <section class="brand-panel">
        <div v-if="desktopLogin" class="desktop-login-brand">
          <div class="desktop-login-intro">
            <h1>产能数据集中查<br>经营分析有依据</h1>
            <div class="desktop-login-art" aria-hidden="true"><i></i><i></i></div>
          </div>
          <div class="desktop-product-tags"><span>放号</span><span>高套</span><span>手宽新增</span></div>
          <ul class="desktop-login-modules" aria-label="系统功能">
            <li><InstallerIcon name="wifi"/>宽带一号工程</li><li><InstallerIcon name="calendar"/>宽带攻坚调度</li>
            <li><InstallerIcon name="user"/>队伍盯控</li><li><InstallerIcon name="search"/>产能速查</li>
            <li><InstallerIcon name="chart"/>生产总览</li><li><InstallerIcon name="file"/>上门配餐</li>
            <li><InstallerIcon name="money"/>装维薪酬</li>
          </ul>
        </div>
        <BrandHeading v-else />
      </section>
      <section class="login-card">
        <h2>欢迎登录</h2><p v-if="desktopLogin" class="desktop-login-subtitle">请使用 OA 手机号进行短信验证</p>
        <div v-if="desktopLogin" class="desktop-login-fields">
          <label for="desktop-login-phone">手机号</label>
          <div class="desktop-login-input"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg><input id="desktop-login-phone" v-model.trim="loginPhone" type="tel" inputmode="tel" autocomplete="tel" maxlength="11" placeholder="请输入 OA 手机号"/></div>
          <label for="desktop-login-code">验证码</label>
          <div class="desktop-login-input desktop-login-code"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6Z"/><path d="m8 12 3 3 5-6"/></svg><input id="desktop-login-code" v-model.trim="loginCode" type="tel" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="请输入验证码"/><button type="button" :disabled="loading || codeSending || codeCountdown > 0" @click="sendCode">{{ codeSending ? '发送中' : codeCountdown > 0 ? `${codeCountdown}s` : '获取验证码' }}</button></div>
        </div>
        <template v-else>
        <label class="login-field"><span>手机号</span><input v-model.trim="loginPhone" type="tel" maxlength="11"
            :placeholder="tvSelected ? '请输入OA手机号' : '请输入手机号'" /></label>
        <label class="login-field"><span>验证码</span>
          <div class="code-row"><input v-model.trim="loginCode" type="tel" maxlength="6" placeholder="请输入验证码" /><button
              type="button" :disabled="loading || codeSending || codeCountdown > 0" @click="sendCode">{{ codeSending ?
                '发送中' : codeCountdown > 0 ? `${codeCountdown}s` : '获取' }}</button></div>
        </label>
        </template>
        <p v-if="authFeedback && !/token未(?:换取|获取)到完整手机号/.test(authFeedback)" class="login-auth-feedback" role="status">{{ authFeedback }}</p>
        <button class="primary-login" type="button" :disabled="loading || codeSending" @click="handleLogin">{{ loading ?
          '登录中' : '登录' }}</button>
        <button v-if="!desktopLogin" class="quick-login" type="button" :disabled="loading || codeSending"
          @click="oneClickLogin">本机号码一键登录</button>
        <label class="login-agreement"><input v-model="agreedToTerms" type="checkbox"
            aria-label="同意登录服务条款和隐私协议" /><span>{{ desktopLogin ? '我已阅读并同意' : '登录即同意' }} <span class="agreement-link">《中国移动号码服务条款》</span><span
              class="agreement-link">《中国移动广东公司电子渠道登录服务协议》</span>和<span
              class="agreement-link">《隐私协议》</span></span></label>
        <div v-if="!desktopLogin" class="network-guide" aria-label="登录网络说明">
          <div class="network-guide-row"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10 5h4M11 18.5h2"/></svg><span class="network-type">4G / 5G</span><span class="network-action">建议使用 <strong>一键登录</strong></span></div>
          <div class="network-guide-row"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8a14 14 0 0 1 18 0M6 11.5a9 9 0 0 1 12 0M9 15a4.5 4.5 0 0 1 6 0"/><circle cx="12" cy="19" r=".7"/></svg><span class="network-type">Wi-Fi 网络</span><span class="network-action">请选择 <strong>短信登录</strong></span></div>
        </div>
        <p v-if="desktopLogin" class="desktop-login-support">无权限或遇到其他问题，请联系管理员</p><div v-if="isMock" class="demo-accounts"><span>演示身份</span><button type="button"
            @click="loginPhone = '13800000009'">超管</button><button type="button"
            @click="loginPhone = '13800000000'">市公司</button><button type="button"
            @click="loginPhone = '13800000001'">分公司</button><button type="button"
            @click="loginPhone = '13800000003'">网格长</button><button type="button" @click="loginPhone='13800000004'">装维</button></div>
      </section>
    </main>
    <main v-else class="dashboard-page" :data-stage="stage" :class="{'workbench-page':stage === 'workbench','production-overview-page':stage === 'overview','broadband-page':stage === 'broadband'}">
      <header v-if="stage === 'workbench' && !tvActive" class="top-bar">
        <div>
          <BrandHeading compact />
          <p>{{ scopeName }} · {{ roleLabel }} <em v-if="isMock">演示数据</em></p>
        </div>
        <button type="button" title="刷新数据" aria-label="刷新数据" @click="refreshDashboard"><span class="toolbar-icon"
            aria-hidden="true"></span></button>
      </header>
      <nav v-if="stage !== 'workbench'" class="breadcrumbs" aria-label="当前位置">
        <button type="button" @click="goWorkbench">工作台</button><span>›</span>
        <template v-if="stage === 'warnings'"><strong>队伍盯控</strong></template><template v-else-if="stage === 'monitor'"><button type="button" @click="openMonitor">队伍盯控</button><span>›</span><strong>{{ isChangeAlert ? '异动预警' : '低产预警' }}</strong></template>
        <template v-else-if="stage === 'installerOrders' || stage === 'installerSalary'"><strong>{{ stage==='installerOrders'?'上门配餐':'装维薪酬' }}</strong></template><template v-else-if="stage === 'campus'"><strong>校园生产管理</strong></template>
        <template v-else-if="stage === 'search'"><strong>产能速查</strong></template>
        <template v-else-if="stage === 'broadband'"><strong>宽带一号工程专项</strong></template>
        <template v-else-if="stage === 'rollout'"><strong>宽带攻坚调度</strong></template>
        <template v-else-if="stage === 'imports'"><strong>数据导入</strong></template>
        <template v-else-if="stage === 'scripts'"><button type="button"
            @click="returnFromScripts">队伍盯控</button><span>›</span><strong>经典话术库</strong></template>
        <template v-else>
          <strong v-if="stage === 'overview'">生产总览</strong>
          <button v-else type="button" @click="goOverview">生产总览</button>
          <template v-if="stage === 'branches' || stage === 'grids' || stage === 'alerts'"><span>›</span><strong
              v-if="stage === 'branches' || (stage === 'alerts' && user.role === 'grid')">{{
                selectedProduct?.productName }}</strong><button v-else type="button" @click="goProduct">{{
                selectedProduct?.productName }}</button></template>
          <template v-if="user.role === 'city' && (stage === 'grids' || stage === 'alerts')"><span>›</span><strong
              v-if="stage === 'grids'">{{ selectedBranch?.branchName }}</strong><button v-else type="button"
              @click="goBranch">{{ selectedBranch?.branchName }}</button></template>
          <template v-if="stage === 'alerts'"><span>›</span><strong>{{ selectedGrid?.gridName }}</strong></template>
        </template>
        <button type="button" class="app-level-back" aria-label="返回上一级" @click="browserNavigation.back()"><span aria-hidden="true">‹</span> 返回</button>
      </nav>
      <template v-if="stage === 'workbench'">
        <section class="workbench-heading">
          <h2>工作台</h2><span v-if="tvActive" class="tv-workbench-subtitle">生产运营 · 一屏直达</span><span v-if="tvActive" class="tv-workbench-scope">{{ scopeName }} · {{ roleLabel }}</span><div class="workbench-actions"><button v-if="!tvActive&&user.role!=='installer'" type="button" class="workbench-tv-button" title="适配65寸电视横屏展示" @click="enterTv"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4"/></svg>电视模式</button><button type="button" class="workbench-logout" :disabled="logoutBusy" @click="handleLogout" aria-label="退出登录"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H5v16h5m5-12 4 4-4 4m-7-4h11"/></svg>{{ logoutBusy ? '登出中…' : tvActive ? '退出登录' : '登出' }}</button></div>
        </section>
        <section v-if="tvActive" class="tv-workbench-hero"><div><h1>一屏掌握生产进度</h1><div class="tv-product-tags"><span>放号</span><span>高套</span><span>手宽新增</span></div></div><div class="tv-hero-art" aria-hidden="true"><i></i><i></i><i></i></div></section>
        <section class="workbench-menu" aria-label="工作台菜单">
          <template v-if="user.role!=='installer'"><h3 class="workbench-group-title">宽带专项</h3>
          <button class="workbench-feature" type="button" @click="openBroadband"><span class="menu-icon menu-icon-blue"><i class="broadband-icon" :style="broadbandIconStyle" aria-hidden="true"></i></span><span class="menu-copy"><strong>宽带一号工程</strong></span><i class="menu-chevron" aria-hidden="true"></i></button>
          <button class="workbench-feature" type="button" @click="openRollout"><span class="menu-icon menu-icon-blue"><i class="menu-glyph menu-glyph-alert" :style="rolloutDispatchStyle" aria-hidden="true"></i></span><span class="menu-copy"><strong>宽带攻坚调度</strong></span><i class="menu-chevron" aria-hidden="true"></i></button>
          <h3 class="workbench-group-title">生产管理</h3>
          <button class="workbench-half" type="button" @click="openMonitor"><span class="menu-icon menu-icon-green"><i
                class="menu-glyph menu-glyph-alert" :style="teamNavIconStyle" aria-hidden="true"></i></span><span
              class="menu-copy"><strong>队伍盯控</strong><small v-if="tvActive">分公司对比，低产异动定位</small></span><i class="menu-chevron" aria-hidden="true"></i></button>
          <button class="workbench-half" type="button" @click="openSearch"><span class="menu-icon menu-icon-green"><i
                class="menu-glyph menu-glyph-search" aria-hidden="true"></i></span><span
              class="menu-copy"><strong>产能速查</strong><small v-if="tvActive">按人员或渠道快速查产能</small></span><i class="menu-chevron" aria-hidden="true"></i></button>
          <button class="workbench-wide" type="button" @click="goOverview"><span class="menu-icon menu-icon-blue"><i
                class="menu-glyph menu-glyph-overview" aria-hidden="true"></i></span><span
              class="menu-copy"><strong>生产总览</strong><small v-if="tvActive">看日月产能与三档目标</small></span><i class="menu-chevron" aria-hidden="true"></i></button>
          </template>
          <h3 class="workbench-group-title">{{ tvActive && user.isSuperAdmin ? '装维与数据' : '装维专区' }}</h3>
          <button class="workbench-half" type="button" @click="openInstaller('orders')"><span class="menu-icon menu-icon-blue"><InstallerIcon name="home"/></span><span class="menu-copy"><strong>上门配餐</strong><small v-if="tvActive">查上门工单，复制推荐方案</small></span><i class="menu-chevron" aria-hidden="true"></i></button>
          <button class="workbench-half" type="button" @click="openInstaller('salary')"><span class="menu-icon menu-icon-green"><InstallerIcon name="money"/></span><span class="menu-copy"><strong>装维薪酬</strong><small v-if="tvActive">按月份查看人员薪酬与成本</small></span><i class="menu-chevron" aria-hidden="true"></i></button>
          <button class="workbench-admin" v-if="user.isSuperAdmin&&user.role!=='installer'" type="button" @click="openImports"><span class="menu-icon menu-icon-blue"><i class="data-import-icon" :style="dataImportIconStyle" aria-hidden="true"></i></span><span class="menu-copy"><strong>数据导入</strong><small v-if="tvActive">导入目标、工单及薪酬数据</small></span><span v-if="tvActive" class="tv-admin-badge">管理员</span><i class="menu-chevron" aria-hidden="true"></i></button>
        </section>
        <footer v-if="tvActive" class="tv-workbench-footer"><span>网格生产 AI 助手</span></footer>
      </template>
      <template v-else-if="stage === 'imports' && user.isSuperAdmin">
        <header class="drill-page-title"><h2>数据导入</h2><p>{{ scopeName }}</p></header>
        <section class="import-legend" aria-label="图标说明">
          <strong v-if="tvActive" class="tv-import-steps">① 下载模板　→　② 按模板填写　→　③ 导入数据</strong><span><i class="action-icon download-icon" aria-hidden="true"></i>下载模板</span>
          <span><i class="action-icon upload-icon" aria-hidden="true"></i>导入数据</span>
        </section>
        <div class="imports-layout"><section class="import-navigation" aria-label="数据导入导航">
          <template v-for="group in importConfig" :key="group.title">
            <template v-if="group.show">
              <h3>{{ group.title }}</h3>
              <div v-for="item in group.items.filter(i => !i.hidden)" :key="item.key" class="import-nav-item">
                <div class="import-nav-label">
                  <span class="menu-icon" :class="`menu-icon-${item.color}`">{{ item.icon }}</span>
                  <span class="menu-copy"><strong>{{ item.label }}</strong></span>
                </div>
                <div class="target-actions">
                  <!-- 下载模板按钮 -->
                  <button type="button" class="icon-action" :disabled="loading || !templateGetters[item.key]" title="下载模板" @click="handleDownloadTemplate(item)">
                    <span class="action-icon download-icon" aria-hidden="true"></span><small v-if="tvActive">模板</small>
                  </button>
                  <button v-if="['installerOrder','installerComplaint'].includes(item.key)" type="button" class="icon-action" :disabled="loading" title="一键清除当前类型工单" @click="requestInstallerClear(item.key==='installerComplaint'?'complaint':'orders')"><span aria-hidden="true">⌫</span><small>清除</small></button>
                  <!-- 导入数据按钮 -->
                  <button type="button" class="icon-action" :disabled="loading || !item.parse" title="导入数据" @click="triggerImport(item)">
                    <span class="action-icon upload-icon" aria-hidden="true"></span><small v-if="tvActive">导入</small>
                  </button>
                </div>
              </div>
            </template>
          </template>
        </section>
        <aside class="import-support"><section v-if="tvActive" class="tv-import-guidance"><h3>导入提示</h3><ol><li>下载当前模板，保留表头及字段格式。</li><li>目标月份按 YYYY-MM 填写。</li><li>同一区域、产品按月份维护目标。</li><li>产品目标支持日/月底线、基础、挑战值。</li></ol></section><UsageLogExport :permission="user" :token="token" /></aside></div>
      </template>
      <template v-else-if="stage === 'overview'">
        <div class="overview-module-top"><header class="overview-module-heading"><div class="overview-module-row"><h2>生产总览</h2><p v-if="tvActive" class="tv-module-description">看区域产能，找经营短板</p><div class="overview-module-meta"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2.5"/></svg>{{ tvActive?tvOverviewScope.label:scopeName }}</span><span>{{ overviewPeriod==='day'?'日数据截至':'月数据截至' }} {{ overviewPeriod==='day'?dailyLabel(selectedCapacityClock):selectedCapacityClock.statDate||'暂无' }}</span><em v-if="isMock">示意数据</em></div><button type="button" class="overview-module-refresh" :disabled="loading" @click="refreshDashboard" aria-label="刷新生产总览">↻<small>刷新</small></button></div></header></div>
        <section class="overview-controls" :class="{'tv-overview-scoped':tvActive}" aria-label="生产类型和数据来源">
          <ChannelTypeFilter v-model="selectedChannelType" @update:model-value="selectedChannel = ''" />
          <div v-if="tvActive" class="tv-overview-scope-filters" role="group" aria-label="生产总览区域筛选">
            <label>分公司<select :value="tvOverviewScope.branchId" aria-label="总览分公司" :disabled="user.role!=='city'" @change="changeTvOverviewBranch($event.target.value)"><option v-if="user.role==='city'" value="">全市</option><option v-for="branch in tvOverviewBranches" :key="branch.branchId" :value="branch.branchId">{{ branch.branchName }}</option></select></label>
            <label>网格<select :value="tvOverviewScope.gridId" aria-label="总览网格" :disabled="user.role==='grid'" @change="changeTvOverviewGrid($event.target.value)"><option v-if="user.role!=='grid'" value="">全部网格</option><option v-for="grid in tvOverviewGrids" :key="grid.gridId" :value="grid.gridId">{{ grid.gridName }}</option></select></label>
          </div>
          <div class="overview-source-tags"><span class="overview-source-capacity"><svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0M4 18c0 4 16 4 16 0"/></svg>产能 · 系统取数</span><span v-if="!selectedChannelType" class="overview-source-target"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="13" r="9"/><circle cx="11" cy="13" r="5"/><path d="m11 13 9-10m-5 0h5v5"/></svg>目标 · 市公司导入</span></div>
          <div v-if="tvActive" class="board-period tv-overview-period" role="group" aria-label="看板统计周期"><button v-for="option in [{id:'day',label:'日'},{id:'month',label:'月'}]" :key="option.id" type="button" :aria-pressed="overviewPeriod===option.id" :class="{active:overviewPeriod===option.id}" @click="overviewPeriod=option.id">{{ option.label }}</button></div>
        </section>
        <ProductionBoard :television="tvActive" v-model:period="overviewPeriod" :items="tvActive?tvOverviewItems:overview" :scope="tvActive?tvOverviewScope.label:scopeName" :stat-date="selectedCapacityClock.statDate" :daily-stat-date="selectedCapacityClock.dailyStatDate" :daily-stat-hour="selectedCapacityClock.dailyStatHour" :demo="isMock"
          :show-targets="!selectedChannelType" :clickable="!tvActive&&user.role !== 'grid'" @open="openProduct" />
        <TvRegionBoard v-if="tvActive" :groups="tvComparisonGroups" :period="overviewPeriod" :level="tvOverviewScope.level==='city'?'city':'branch'" :show-targets="!selectedChannelType" :title="tvOverviewScope.gridId?tvOverviewScope.label+'产能明细':undefined" />
        <!-- AI 分析结果：电视模式下常驻通栏展示，三段并列 -->
        <section v-if="aiAnalysis.loading || aiAnalysis.error || aiAnswerOverview" class="ai-analysis-card" :class="{'ai-analysis-inline':tvActive}" aria-label="AI 经营分析">
          <header class="ai-analysis-head">
            <h3>AI 经营分析</h3>
            <span v-if="aiUpdatedAtOverview">更新于 {{ formatTime(aiUpdatedAtOverview) }}</span>
          </header>
          <p v-if="aiAnalysis.loading" class="ai-analysis-hint">加载中...</p>
          <p v-else-if="aiAnalysis.error" class="ai-analysis-error">{{ aiAnalysis.error }}</p>
          <AiAnalysisContent v-else :answer="aiAnswerOverview" :demo="isMock" :columns="tvActive" />
        </section>
        <section v-if="!tvActive" class="product-section">
          <div class="section-head">
            <h2>{{ selectedChannelType ? '产能表现' : '产能与目标' }}</h2><span v-if="user.role !== 'grid'">点击指标查看下级</span>
          </div>
          <p class="production-cutoff">{{ capacityCutoffLabel }}<span v-if="isMock"> · 演示数据</span></p>
          <CapacityCard :show-targets="!selectedChannelType" v-for="item in overview" :key="item.productId"
            :title="item.productName" :item="item" :unit="item.unit" :product-id="item.productId" :stat-date="selectedCapacityClock.statDate"
            :icon="productIcon(item.productId)" :clickable="user.role !== 'grid'" @open="openProduct(item.productId)" />
        </section>
      </template>
      <template v-else-if="stage === 'branches'">
        <header class="drill-page-title production-drill-title">
          <h2>{{ selectedProduct?.productName }}产能</h2>
          <p>全市 · 分公司</p>
          <ChannelTypeFilter v-model="selectedChannelType" @update:model-value="selectedChannel = ''" />
        </header>
        <p class="production-cutoff">{{ capacityCutoffLabel }}<span v-if="isMock"> · 演示数据</span></p>
        <CapacityCard :show-targets="!selectedChannelType" :title="'全市' + selectedProduct?.productName"
          :item="cityMetric" :unit="selectedProduct?.unit" :product-id="selectedProductId" :stat-date="selectedCapacityClock.statDate"
          :icon="productIcon(selectedProductId)" :clickable="false" />
        <section class="drill-list">
          <div class="section-head">
            <h2>分公司产能</h2><span>{{ branchMetrics.length }} 个</span>
          </div>
          <CapacityCard :show-targets="!selectedChannelType" v-for="item in branchMetrics" :key="item.branchId"
            :title="item.branchName" :item="item" :unit="selectedProduct?.unit" :product-id="selectedProductId" :stat-date="selectedCapacityClock.statDate"
            @open="openBranch(item.branchId)" />
        </section>
      </template>
      <template v-else-if="stage === 'grids'">
        <header class="drill-page-title production-drill-title">
          <h2>{{ selectedProduct?.productName }}产能</h2>
          <p>{{ selectedBranch?.branchName }} · 网格</p>
          <ChannelTypeFilter v-model="selectedChannelType" @update:model-value="selectedChannel = ''" />
        </header>
        <p class="production-cutoff">{{ capacityCutoffLabel }}<span v-if="isMock"> · 演示数据</span></p>
        <!-- 分公司 AI 分析 -->
        <section v-if="aiAnalysis.loading || aiAnalysis.error || aiAnswerBranch" class="ai-analysis-card">
          <header class="ai-analysis-head">
            <h3>AI 经营分析 · {{ selectedBranch?.branchName }}</h3>
            <span v-if="aiUpdatedAtBranch">更新于 {{  formatTime(aiUpdatedAtBranch) }}</span>
          </header>
          <p v-if="aiAnalysis.loading" class="ai-analysis-hint">加载中...</p>
          <p v-else-if="aiAnalysis.error" class="ai-analysis-error">{{ aiAnalysis.error }}</p>
          <AiAnalysisContent v-else :answer="aiAnswerBranch" :demo="isMock" />
        </section>
        <CapacityCard :show-targets="!selectedChannelType"
          :title="selectedBranch?.branchName + selectedProduct?.productName" :item="branchMetric"
          :unit="selectedProduct?.unit" :product-id="selectedProductId" :stat-date="selectedCapacityClock.statDate" :icon="productIcon(selectedProductId)"
          :clickable="false" />
        <section class="drill-list">
          <div class="section-head">
            <h2>网格产能</h2><span>{{ gridMetrics.length }} 个</span>
          </div>
          <CapacityCard :show-targets="!selectedChannelType" v-for="item in gridMetrics" :key="item.gridId"
            :title="item.gridName" :item="item" :unit="selectedProduct?.unit" :product-id="selectedProductId" :stat-date="selectedCapacityClock.statDate"
            :clickable="false" />
        </section>
      </template>
      <template v-else-if="stage === 'warnings'"></template>
      <template v-else-if="stage === 'monitor' || stage === 'alerts'">
        <section class="alert-heading">
          <h2>{{ isChangeAlert ? '异动预警' : '低产预警' }}</h2><span>{{ stage === 'monitor' ? monitorScopeLabel :
            selectedGrid?.gridName }} · {{ roleLabel }}</span>
        </section>
        <!-- 网格 AI 分析（仅 stage=alerts 时显示） -->
        <section v-if="stage === 'alerts' && (aiAnalysis.loading || aiAnalysis.error || aiAnswerGrid)" class="ai-analysis-card">
          <header class="ai-analysis-head">
            <h3>AI 经营分析 · {{ selectedGrid?.gridName }}</h3>
            <span v-if="aiUpdatedAtGrid">更新于 {{  formatTime(aiUpdatedAtGrid) }}</span>
          </header>
          <p v-if="aiAnalysis.loading" class="ai-analysis-hint">加载中...</p>
          <p v-else-if="aiAnalysis.error" class="ai-analysis-error">{{ aiAnalysis.error }}</p>
          <AiAnalysisContent v-else :answer="aiAnswerGrid" :demo="isMock" />
        </section>
        <section class="filter-card">
          <div class="monitor-filters">
            <label v-if="stage === 'monitor' && user.role === 'city'" class="monitor-filter">分公司<select
                v-model="monitorBranchId" @change="onMonitorBranchChange">
                <option value="">全市</option>
                <option v-for="branch in monitorBranches" :key="branch.branchId"
                  :value="branch.branchId">{{ branch.branchName }}</option>
              </select></label>
            <label v-if="stage === 'monitor'" class="monitor-filter">网格<select v-model="monitorGridId"
                :disabled="user.role === 'grid'" @change="selectedChannel = ''">
                <option v-if="user.role !== 'grid'" value="">全部网格</option>
                <option v-for="grid in monitorGrids" :key="grid.gridId" :value="grid.gridId">{{ grid.gridName }}
                </option>
              </select></label>
            <div v-else class="monitor-readonly"><span>所在网格</span><strong>{{ selectedGrid?.gridName }}</strong></div>
            <label v-if="stage === 'monitor'" class="monitor-filter">产品<select v-model="monitorProductId"
                @change="onMonitorProductChange">
                <option v-for="product in dashboard.products" :key="product.productId" :value="product.productId">{{
                  product.productName }}</option>
              </select></label>
            <div v-else class="monitor-readonly"><span>产品</span><strong>{{ selectedProduct?.productName }}</strong>
            </div>
            <div v-if="!isChangeAlert" class="threshold-control"><span>低产阈值</span>
              <div><button type="button" aria-label="降低阈值" @click="adjustThreshold(-1)">−</button><input
                  v-model.number="threshold" type="number" min="0" :step="thresholdStep" aria-label="低产阈值" /><button
                  type="button" aria-label="提高阈值" @click="adjustThreshold(1)">+</button></div>
            </div>
            <label v-if="!isChangeAlert" class="period-field"><span>统计周期</span><select v-model="alertPeriod" aria-label="预警统计周期">
                <option value="month">本月</option>
                <option value="day">当日</option>
              </select></label>
            <label v-if="isChangeAlert" class="monitor-filter">日均减少率（%）<input v-model.number="declineRate" type="number" min="0" max="100" step="1" aria-label="日均减少率" /></label>
            <label v-if="isChangeAlert" class="monitor-filter">日均减少值（{{ activeProduct?.unit }}/日）<input v-model.number="declineValue" type="number" min="0" step="0.1" aria-label="日均减少值" /></label>
            <div v-if="isChangeAlert" class="monitor-readonly"><span>统计周期</span><strong>本月与上月同期</strong></div>
          </div>
          <p class="alert-data-date" style="color:#7188a0;font-size:12px;margin:12px 0 0">数据截至 {{ alertCutoffLabel }}</p><div class="filter-footer"><small v-if="isChangeAlert">日均下降 ≥ {{ declineRate }}%，且减少 ≥ {{ declineValue }} {{ activeProduct?.unit }}/日</small><small v-else>{{ tab === 'people' ? '直销人员' : '渠道合计' }}产能 ≤ {{ cleanThreshold }} {{
            activeProduct?.unit }}，0 为零产</small><div class="filter-actions"><button type="button" @click="applyFilters">筛选</button><button type="button" class="alert-export" :disabled="!alertResult || alertLoading || loading || exportBusy" title="导出当前筛选条件下全部预警分类" @click="exportAlerts"><i class="export-alert-icon" :style="exportIconStyle" aria-hidden="true"></i>{{ exportBusy ? '导出中' : '导出Excel' }}</button></div></div>
        </section>
        <p v-if="alertLoading" aria-live="polite">正在查询预警...</p>
        <p v-if="alertError" role="alert">{{ alertError }}</p>
        <template v-if="alertResult">
          <section class="alert-overview" aria-label="预警概览">
            <header class="alert-overview-heading"><h3>预警概览</h3><span>当前筛选范围</span></header>
            <div class="alert-summary">
              <article v-for="category in alertCategories" :key="category.id" class="alert-overview-card" :class="{'has-warning':category.count>0}">
                <header><span class="alert-overview-icon" :class="'icon-'+category.id" aria-hidden="true"><svg viewBox="0 0 24 24"><template v-if="category.id==='people'"><circle cx="9" cy="7" r="4"/><path d="M2 21v-3a7 7 0 0 1 14 0v3m1-17a4 4 0 0 1 0 8m1 3a6 6 0 0 1 4 6"/></template><template v-else-if="category.id==='stars'"><path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/></template><template v-else><path d="M3 10v11h18V10M2 4h20l-2 6a3 3 0 0 1-5 0 3 3 0 0 1-6 0 3 3 0 0 1-5 0zM9 21v-7h6v7"/></template></svg></span><div><h4>{{ category.id==='people'?'直销队伍':category.label }}</h4><p>总规模 {{ category.total === null ? '—' : displayNumber(category.total) }}{{ category.id==='people'?'人':'个' }}</p></div></header>
                <div class="alert-overview-main"><span>{{ isChangeAlert?'异动预警':'低产预警' }}</span><strong>{{ category.count }}<small>{{ category.id==='people'?'人':'个' }}</small></strong></div>
                <footer><span>预警率</span><strong>{{ category.rate === null ? '—' : category.rate+'%' }}</strong></footer>
              </article>
            </div>
          </section>
          <div class="tabs alert-category-tabs" role="tablist" aria-label="预警分类"><button
              v-for="category in alertCategories" :key="category.id" type="button" role="tab"
              :aria-selected="tab === category.id" :class="{ active: tab === category.id }"
              @click="selectAlertCategory(category.id)">{{ category.label }}</button></div>
          <section v-if="tab === 'people'" class="list-section">
            <article v-for="item in lowPeople" :key="`${item.gridId}-${item.staffId}`" class="person-card"
              :data-category="normalizeChannelType(item.channelType)" :class="{ zero: item.production === 0 }"><span
                class="person-avatar" aria-hidden="true"></span>
              <div class="person-main"><strong>{{ item.staffName }}</strong><span class="person-category">{{
                item.staffRole || '岗位未提供' }} · {{ item.staffId || '员工编号未提供' }}</span><span
                  class="alert-organization">{{ branchName(item.branchId) }} · {{ gridName(item.gridId) || '网格未提供'
                  }}</span></div>
              <div class="person-score"><strong>{{ displayNumber(item.production) }}</strong><span>{{
                activeProduct?.unit }}</span></div>
              <p>{{ isChangeAlert ? '异动' : item.production === 0 ? '零产' : '低产' }}</p>
              <div v-if="isChangeAlert" class="change-comparison"><span>上月同期日均 {{ displayNumber(item.previousAverage) }} · 本月日均 {{ displayNumber(item.monthAverage) }} {{ activeProduct?.unit }}/日</span><strong>-{{ displayNumber(item.declineValue) }} {{ activeProduct?.unit }}/日（-{{ displayNumber(item.declineRate) }}%）</strong></div>
            </article>
            <p v-if="!lowPeople.length" class="empty-state">当前条件下暂无{{ isChangeAlert ? '异动' : '低产' }}人员</p>
          </section>
          <section v-else class="list-section">
            <article v-for="item in displayedChannels"
              :key="`${item.gridId}-${item.channelCode || item.channel}-${item.channelType}`" class="person-card channel-warning-card"
              :data-category="item.channelType" :class="{ zero: item.production === 0 }">
              <span class="channel-warning-avatar" :style="channelWarningIconStyle" aria-hidden="true"></span>
              <div class="person-main"><strong>{{ tab === 'tail' ? item.microChannelName || item.channel : item.channel }}</strong>
                <span class="person-category">{{ tab === 'halls' ? '营业厅' : tab === 'stars' ? (item.channelStar ? item.channelStar : '星级未提供') : item.serviceProvider || '区域服务商未提供' }}<template v-if="tab !== 'tail'"> · {{ item.channelCode || '渠道编码未提供' }}</template></span>
                <span class="alert-organization">{{ branchName(item.branchId) }} · {{ gridName(item.gridId) || '网格未提供' }}</span>
                <span v-if="tab === 'tail' &amp;&amp; item.staffCount != null" class="channel-member-count">人员规模 {{ item.staffCount }} 人</span>
              </div>
              <div class="person-score"><strong>{{ displayNumber(item.production) }}</strong><span>{{ activeProduct?.unit }}</span></div>
              <p>{{ isChangeAlert ? '异动' : item.production === 0 ? '零产' : '低产' }}</p>
              <div v-if="isChangeAlert" class="change-comparison"><span>上月同期日均 {{ displayNumber(item.previousAverage) }} · 本月日均 {{ displayNumber(item.monthAverage) }} {{ activeProduct?.unit }}/日</span><strong>-{{ displayNumber(item.declineValue) }} {{ activeProduct?.unit }}/日（-{{ displayNumber(item.declineRate) }}%）</strong></div>
            </article>
            <p v-if="!displayedChannels.length" class="empty-state">当前条件下暂无{{ isChangeAlert ? '异动' : '低产' }}渠道</p>
          </section>
        </template>
        <button v-if="showSalesScriptLibrary" class="script-library-entry" type="button" @click="openScriptLibrary"><span class="script-library-icon"
            aria-hidden="true"></span><span><strong>经典话术库</strong><small>产品话术 · 沟通参考</small></span><i
            class="menu-chevron" aria-hidden="true"></i></button>
      </template>
      <template v-else-if="stage === 'scripts' && showSalesScriptLibrary">
        <header class="drill-page-title">
          <h2>经典话术库</h2>
          <p>{{ scopeName }}</p>
        </header>
        <div class="script-product-tabs" role="tablist" aria-label="话术产品"><button v-for="product in dashboard.products"
            :key="product.productId" type="button" role="tab" :aria-selected="scriptProductId === product.productId"
            :class="{ active: scriptProductId === product.productId }" @click="scriptProductId = product.productId">{{
              product.productName }}</button></div>
        <SalesScriptPanel :key="scriptProductId" :expanded="true" :script="libraryScript" :product-id="scriptProductId"
          :product-name="libraryProduct?.productName" :can-edit="false" :busy="loading" @copied="showToast('话术已复制')"
          @error="showToast($event, 'warning')" />
      </template>
      <template v-else-if="stage === 'search'"></template>
      <template v-else-if="stage === 'campus'">
        <CampusAnalysis :phone="user.phone" :token="token" />
      </template>
      <template v-else-if="stage==='installerOrders'||stage==='installerSalary'"></template>
      <template v-else-if="stage === 'rollout'"></template>
      <template v-else-if="stage === 'broadband'"></template>
      <KeepAlive :key="token+':'+moduleCacheVersion+':'+installerRefreshVersion" :max="10">
        <TeamControl key="TeamControl" v-if="stage === 'warnings'" :television="tvActive" :permission="user" :products="dashboard.products" :token="token" :demo="isMock" :navigation-state="teamNavigation" @navigation-change="teamNavigation=$event" />
        <CapacitySearch key="CapacitySearch" v-else-if="stage === 'search'" :television="tvActive" :dashboard="dashboard" :grid-ids="scopeGridIds" :scope="scopeName" :demo="isMock"
          :query-api="searchQuery" />
        <BroadbandRollout key="BroadbandRollout" v-else-if="stage === 'rollout'" :television="tvActive" :permission="user" :token="token" :navigation-state="rolloutNavigation" @navigation-change="rolloutNavigation=$event" />
        <BroadbandAnalysis key="BroadbandAnalysis" v-else-if="stage === 'broadband'" :television="tvActive" :navigation-state="broadbandNavigation" @navigation-change="broadbandNavigation = $event" @back-to-workbench="goWorkbench" :permission="user" :organization="dashboard.organization" :stat-date="selectedCapacityClock.statDate" :scope="scopeName" :token="token" />
        <TvInstallerWorkspace v-else-if="stage==='installerOrders'&&tvActive" key="orders-TvInstallerWorkspace" module="orders" :permission="user" :token="token" :navigation-state="installerNavigation.orders" @navigation-change="installerNavigation.orders=$event" @import-request="importInstallerFromPage" @template-request="downloadInstallerTemplate" @clear-request="requestInstallerClear"/>
        <InstallerWorkspace v-else-if="stage==='installerOrders'&&!tvActive" key="orders-InstallerWorkspace" module="orders" :permission="user" :token="token" :navigation-state="installerNavigation.orders" @navigation-change="installerNavigation.orders=$event" @import-request="importInstallerFromPage" @template-request="downloadInstallerTemplate" @clear-request="requestInstallerClear"/>
        <TvInstallerWorkspace v-else-if="stage==='installerSalary'&&tvActive" key="salary-TvInstallerWorkspace" module="salary" :permission="user" :token="token" :navigation-state="installerNavigation.salary" @navigation-change="installerNavigation.salary=$event" @import-request="importInstallerFromPage" @template-request="downloadInstallerTemplate" @clear-request="requestInstallerClear"/>
        <InstallerWorkspace v-else-if="stage==='installerSalary'&&!tvActive" key="salary-InstallerWorkspace" module="salary" :permission="user" :token="token" :navigation-state="installerNavigation.salary" @navigation-change="installerNavigation.salary=$event" @import-request="importInstallerFromPage" @template-request="downloadInstallerTemplate" @clear-request="requestInstallerClear"/>
      </KeepAlive>
      <nav v-if="stage!=='workbench'&&user.role==='installer'" class="bottom-nav" aria-label="装维主导航"><button type="button" @click="goWorkbench"><InstallerIcon name="home"/><span>工作台</span></button><button type="button" :class="{active:stage==='installerOrders'}" @click="openInstaller('orders')"><InstallerIcon name="file"/><span>上门配餐</span></button><button type="button" :class="{active:stage==='installerSalary'}" @click="openInstaller('salary')"><InstallerIcon name="money"/><span>装维薪酬</span></button></nav>
      <nav v-else-if="stage !== 'workbench'" class="bottom-nav" aria-label="主导航"><button type="button"
          :class="{ active: stage === 'campus' }" @click="goWorkbench"><i class="bottom-icon bottom-home"
            aria-hidden="true"></i><span>工作台</span></button><button type="button"
          :class="{ active: stage === 'broadband' }" @click="openBroadband"><i
            class="bottom-icon bottom-broadband" :style="broadbandIconStyle" aria-hidden="true"></i><span>宽带一号</span></button><button type="button"
          :class="{ active: ['warnings', 'monitor', 'alerts'].includes(stage) }" @click="openMonitor"><i
            class="bottom-icon bottom-alert" :style="teamNavIconStyle" aria-hidden="true"></i><span>队伍盯控</span></button></nav>
    </main>
    <main v-if="loading" class="loading-mask"><span class="loading-spinner"></span><span>{{ loadingText || '加载中...' }}</span><small v-if="loadingText" class="loading-note">导入进行中，请勿关闭当前页面或刷新</small></main>
    <div v-if="toast.show" class="toast" :class="toast.type">{{ toast.message }}</div>
    <div v-if="installerClearTarget" class="import-error-mask" @click.self="!installerClearing&&(installerClearTarget='')"><section class="import-error-sheet installer-clear-dialog" role="dialog" aria-modal="true" aria-label="清除工单确认"><header><h3>清除{{ installerClearTarget==='complaint'?'投诉单':'开通及提速单' }}</h3></header><p>清除范围：{{ installerClearTarget==='complaint'?'投诉单':'开通及提速单' }}的全部工单。清除后可重新导入最新数据。</p><p>确认清除后，原工单数据将被删除。</p><footer><button type="button" :disabled="installerClearing" @click="installerClearTarget=''">取消</button><button type="button" :disabled="installerClearing" @click="confirmInstallerClear">{{ installerClearing?'正在清除…':'确认清除' }}</button></footer></section></div>
    <!-- 全局唯一的文件上传组件 -->
    <input ref="unifiedFileInput" type="file" accept=".xlsx,.xls,.csv" hidden @change="handleUnifiedFileChange" />
    <div v-if="importErrorVisible" class="import-error-mask" @click.self="importErrorVisible = false">
      <section class="import-error-sheet">
        <header class="import-error-header">{{ importErrorTitle }}</header>
        <div class="import-error-body">
          <div v-for="(msg, i) in importErrorList" :key="i" class="import-error-item">{{ msg }}</div>
        </div>
        <footer class="import-error-footer">
          <button type="button" @click="importErrorVisible = false">知道了</button>
        </footer>
      </section>
    </div>
  </div>
</template>
<script setup>
import { computed, nextTick, onMounted, onUnmounted, provide, reactive, ref, watch } from 'vue'
import {dailyLabel,dailyDate} from './utils/dailyReporting.js'
import TvModeToolbar from './components/TvModeToolbar.vue'
import TvBrand from './components/TvBrand.vue'
import TvRegionBoard from './components/TvRegionBoard.vue'
import {useDisplayMode} from './composables/useDisplayMode.js'
import {createBrowserNavigation} from './utils/browserNavigation.js'
import {installSwipeBack} from './utils/swipeBack.js'
import {createSessionPersistence,isExpiredSessionError} from './utils/sessionPersistence.js'
import lowWarningIcon from './assets/warning-icons/triangle-alert.svg'
import changeWarningIcon from './assets/warning-icons/chart-no-axes-combined.svg'
import broadbandIcon from './assets/product-icons/wifi.svg'
import rolloutDispatchIcon from './assets/ui-icons/board-dispatch.svg'
import { isMock } from './api/client'
import { sendLoginCode, loginWithCode, loginWithOneClick, logoutSession, loginWithWechatCode } from './api/auth.js'
import { fetchChangeAlerts, fetchDashboard, fetchPermission, getMobileByToken, fetchAlerts, queryCapacity, importCapacity, importRows, importTargets, saveSalesScript, importSalesScripts, fetchAiAnalysis } from './api/production'
import { monitorBranchOptions } from './utils/monitorBranches.js'
import {productionDrillBranches,productionDrillGrids} from './utils/productionDrillOrganizations.js'
import ChannelTypeFilter from './components/ChannelTypeFilter.vue'
import BroadbandAnalysis from './components/BroadbandAnalysis.vue'
import BroadbandRollout from './components/BroadbandRollout.vue'
import { normalizeChannelType } from './utils/channelTypes.js'
import CapacityCard from './components/CapacityCard.vue'
import SalesScriptPanel from './components/SalesScriptPanel.vue'
import ProductionBoard from './components/ProductionBoard.vue'
import BrandHeading from './components/BrandHeading.vue'
import AiAnalysisContent from './components/AiAnalysisContent.vue'
import CampusAnalysis from './components/CampusAnalysis.vue'
import { buildAlertExport, createAlertWorkbook } from './utils/alertExport.js'
import downloadIcon from './assets/action-icons/download.svg'
import uploadIcon from './assets/action-icons/upload.svg'
import channelWarningIcon from './assets/ui-icons/store.svg'
import CapacitySearch from './components/CapacitySearch.vue'
import {clearTeamControlCache} from './utils/teamControlCache.js'
import TeamControl from './components/TeamControl.vue'
import InstallerWorkspace from './components/InstallerWorkspace.vue'
import TvInstallerWorkspace from './components/TvInstallerWorkspace.vue'
import InstallerIcon from './components/InstallerIcon.vue'
import {fetchInstallerMeta,importInstallerData,clearInstallerData} from './api/installer.js'
import {installerOrderRows,installerComplaintRows,installerSalaryRows,installerTemplate,parseInstallerFile} from './utils/imports/installer.js'
import UsageLogExport from './components/UsageLogExport.vue'
import {createUsageTracker,notifyUsageExport} from './utils/usageTracking.js'
import {recordUsageEvents} from './api/usageLogs.js'
import teamUsersIcon from './assets/ui-icons/users-round.svg'
import { buildCapacityMetric, capacityClock } from './utils/capacityMetrics.js'
import { parseCsv, parseExcelFile, normalizeCapacityRows, downloadCsv, ensureXlsx } from './utils/imports/helpers.js'
import { channelInfoRows, channelInfoTemplateCsv } from './utils/imports/channelInfo.js'
import { terminalInfoRows, terminalInfoTemplateCsv } from './utils/imports/terminalInfo.js'
import { staffInfoRows, staffInfoTemplateCsv } from './utils/imports/staffInfo.js'
import { staffBroadbandRows, staffBroadbandTemplateCsv, staffCategoryRows, staffCategoryTemplateCsv, areaContractorRows, areaContractorTemplateCsv } from './utils/imports/monthlyTargets.js'
import { regionCapacityRows, regionCapacityTemplateCsv } from './utils/imports/regionCapacity.js'
import { channelCapacityRows, channelCapacityTemplateCsv } from './utils/imports/channelCapacity.js'
import { staffCapacityRows, staffCapacityTemplateCsv } from './utils/imports/staffCapacity.js'
import { permissionRows, permissionTemplateCsv } from './utils/imports/permission.js'
import { validateScriptImport, scriptTemplateCsv } from './utils/imports/salesScript.js'
import { parseTargetFile, targetTemplateCsv } from './utils/imports/targets.js'
import { staffOwnRows, staffOwnTemplateCsv } from './utils/imports/staffOwn.js'
import { regionCapacityDailyRows, regionCapacityDailyTemplateCsv } from './utils/imports/regionCapacityDaily.js'
import { channelCapacityDailyRows, channelCapacityDailyTemplateCsv } from './utils/imports/channelCapacityDaily.js'
import { staffCapacityDailyRows, staffCapacityDailyTemplateCsv } from './utils/imports/staffCapacityDaily.js'
import { chnManagerRows, chnManagerTemplateCsv } from './utils/imports/chnManager.js'
import { selfTeamRows, selfTeamTemplateCsv } from './utils/imports/selfTeam.js'
// ==================== 图标与样式 ====================
const teamNavIconStyle={mask:'url("'+teamUsersIcon+'") center / contain no-repeat',"-webkit-mask":'url("'+teamUsersIcon+'") center / contain no-repeat'}
const warningIcons = {
  low: { '--warning-icon': `url(${JSON.stringify(lowWarningIcon)})` },
  change: { '--warning-icon': `url(${JSON.stringify(changeWarningIcon)})` }
}
const exportIconStyle = { '--export-icon': `url(${JSON.stringify(downloadIcon)})` }
const rolloutDispatchStyle={mask:'url("'+rolloutDispatchIcon+'") center / contain no-repeat',"-webkit-mask":'url("'+rolloutDispatchIcon+'") center / contain no-repeat'}
const broadbandIconStyle = { '--broadband-icon': `url("${broadbandIcon}")` }
const channelWarningIconStyle = { '--channel-warning-icon': `url("${channelWarningIcon}")` }
const dataImportIconStyle = { '--import-icon': `url(${JSON.stringify(uploadIcon)})` }
// ==================== 全局状态 ====================
const exportBusy = ref(false)
const alertSnapshot = ref(null)
const overviewPeriod = ref('day')
const page = ref('login')
const sessionChecking=ref(true),logoutBusy=ref(false)
let sessionVersion=0,sessionValidation=null
let persistentStorage=null
try{persistentStorage=window.localStorage}catch{/* Browsers may forbid persistence. */}
const sessionStore=createSessionPersistence(persistentStorage,['wgsc-session-v1',import.meta.env.VITE_APP_ID||'',import.meta.env.VITE_ACTIVITY_ID||'',isMock?'mock':'real'].join(':'))
const cancelledSession=()=>Object.assign(new Error('登录状态已变化'),{cancelled:true})
const stage = ref('workbench')
const {tvActive,tvSelected,tvShellStyle,fullscreen,fullscreenHint,fullscreenSupported,enterTv,leaveTv,toggleFullscreen}=useDisplayMode(computed(()=>page.value==='dashboard'))
function navigateTv(destination){
 const actions={workbench:goWorkbench,overview:goOverview,broadband:openBroadband,rollout:openRollout,warnings:openMonitor,search:openSearch,imports:openImports,installerOrders:()=>openInstaller('orders'),installerSalary:()=>openInstaller('salary')}
 actions[destination]?.()
}

// Desktop uses SMS; mobile retains its existing one-click sign-in option.
const desktopLoginWidth=ref(window.innerWidth)
const desktopLogin=computed(()=>tvSelected.value||desktopLoginWidth.value>=1024)
const updateLoginWidth=()=>{desktopLoginWidth.value=window.innerWidth}
onMounted(()=>window.addEventListener('resize',updateLoginWidth))
onUnmounted(()=>window.removeEventListener('resize',updateLoginWidth))
const loading = ref(false)
const loadingText = ref('')
function showImportProgress(current, total) { loadingText.value = `正在导入第 ${current}/${total} 批` }
const token = ref('')
const loginPhone = ref('')
const loginCode = ref('')
const codeSending = ref(false)
const codeCountdown = ref(0)
const authFeedback = ref('')
let codeTimer
const agreedToTerms = ref(false)
const user = reactive({ name: '', phone: '', role: '', branchId: '', branchName: '', gridId: '', gridName: '', cityName: '', isSuperAdmin: false })
const dashboard = reactive({ organization: { cityName: '', branches: [], grids: [] }, statDate: '', missingCapacityIsZero: false, dailyStatDate: undefined, dailyStatHour: '', products: [], targets: [], rows: [], dailyRows: [], salesScripts: [] })
const usageTracker=createUsageTracker(recordUsageEvents,{onError:()=>{}})
const usageModules={workbench:'工作台',imports:'数据导入',overview:'生产总览',branches:'生产总览',grids:'生产总览',alerts:'低产预警',monitor:'低产预警',warnings:'队伍盯控',search:'产能速查',rollout:'宽带攻坚调度',broadband:'宽带一号工程',campus:'校园生产管理',scripts:'经典话术',installerOrders:'上门配餐',installerSalary:'装维薪酬'}
let lastUsageModule=''
watch([page,stage],()=>{
 if(page.value!=='dashboard'){lastUsageModule='';return}
 const moduleName=usageModules[stage.value]
 if(moduleName && moduleName!==lastUsageModule){lastUsageModule=moduleName;usageTracker.record('进入模块',moduleName)}
},{flush:'post'})
function onUsageExport(event){
 if(page.value!=='dashboard')return
 usageTracker.record('导出',event.detail?.moduleName||usageModules[stage.value]||'工作台')
}
onMounted(()=>window.addEventListener('wgsc-usage-export',onUsageExport))
onUnmounted(()=>{window.removeEventListener('wgsc-usage-export',onUsageExport);usageTracker.reset()})
const selectedProductId = ref('')
const selectedBranchId = ref('')
const selectedGridId = ref('')
const alertMode = ref('low')
const declineRate = ref(30)
const declineValue = ref(5)
const isChangeAlert = computed(() => stage.value === 'monitor' && alertMode.value === 'change')
const monitorBranchId = ref('')
const monitorGridId = ref('')
const monitorProductId = ref('')
const selectedChannel = ref('')
const selectedChannelType = ref('')
const selectedCapacityClock=computed(()=>capacityClock(dashboard,selectedChannelType.value))
const threshold = ref(1)
const alertPeriod = ref('month')
const tab = ref('people')
const toast = reactive({ show: false, type: 'success', message: '' })
const importErrorVisible = ref(false)
const importErrorTitle = ref('')
const importErrorList = ref([])
const alertResult = ref(null)
const alertLoading = ref(false), alertError = ref('')
let alertSequence = 0
// ==================== 数据导入配置中心 ====================
const importConfig = [
  {
    title: '权限',
    items: [
      { key: 'permission', label: '人员权限表', icon: '人', color: 'green', parse: permissionRows }
    ],
    show: true
  },
  {
    title: '基础资料',
    items: [
      { key: 'channelInfo', label: '渠道维度', icon: '渠', color: 'blue', parse: channelInfoRows },
      { key: 'terminal', label: '末梢维度', icon: '末', color: 'blue', parse: terminalInfoRows },
      { key: 'areaContractor', label: '包片商维度', icon: '商', color: 'blue', parse: areaContractorRows },
      { key: 'staff', label: '自控团队工号', icon: '控', color: 'blue', parse: staffInfoRows },
      { key: 'staffOwn', label: '自有团队工号', icon: '有', color: 'blue', parse: staffOwnRows },
      { key: 'chnManager', label: '渠道看管表', icon: '管', color: 'blue', parse: chnManagerRows },
      { key: 'selfTeam', label: '自控队伍看管表', icon: '看', color: 'blue', parse: selfTeamRows }
    ],
    show: true
  },
  {
    title: '产能数据',
    items: [
      { key: 'region', label: '区域总产能', icon: '区', color: 'green', parse: regionCapacityRows, isCapacity: true },
      { key: 'channel', label: '渠道总产能', icon: '渠', color: 'green', parse: channelCapacityRows, isCapacity: true },
      { key: 'staffCapacity', label: '工号总产能', icon: '工', color: 'green', parse: staffCapacityRows, isCapacity: true },
      { key: 'regionDay', label: '区域日产能', icon: '区', color: 'green', parse: regionCapacityDailyRows, isCapacity: true, isDaily: true },
      { key: 'channelDay', label: '渠道日产能', icon: '渠', color: 'green', parse: channelCapacityDailyRows, isCapacity: true, isDaily: true },
      { key: 'staffDay', label: '工号日产能', icon: '工', color: 'green', parse: staffCapacityDailyRows, isCapacity: true, isDaily: true }
    ],
     show: false
  },
  {
    title:'装维数据',items:[{key:'installerOrder',label:'开通及提速单',icon:'单',color:'blue',parse:installerOrderRows},{key:'installerComplaint',label:'投诉单配餐',icon:'诉',color:'blue',parse:installerComplaintRows},{key:'installerSalary',label:'装维薪酬',icon:'薪',color:'green',parse:installerSalaryRows}],show:true
  },
  {
    title: '目标管理',
    items: [
      { key: 'target', label: '产品目标', icon: '产', color: 'yellow', parse: 'target' },
      { key: 'staffBroadbandTarget', label: '营业员终端员-手宽月度目标', icon: '营', color: 'yellow', parse: staffBroadbandRows },
      { key: 'staffCategoryTarget', label: '人员分类月度目标', icon: '员', color: 'yellow', parse: staffCategoryRows },
      { key: 'script', label: '经典话术', icon: '术', color: 'yellow', parse: 'script', hidden: !showSalesScriptLibrary }
    ],
     show: true
  }
]
const templateGetters = {
  installerOrder:()=>['装维上门工单配餐_导入模板.csv',installerTemplate('orders')],
  installerComplaint:()=>['投诉单配餐_导入模板.csv',installerTemplate('complaint')],
  installerSalary:()=>['装维薪酬_导入模板.csv',installerTemplate('salary')],
  permission: () => ['人员权限表导入模板.csv', permissionTemplateCsv()],
  channelInfo: () => ['渠道维度表导入模板.csv', channelInfoTemplateCsv()],
  terminal: () => ['末梢维度表导入模板.csv', terminalInfoTemplateCsv()],
  staff: () => ['自控团队工号表导入模板.csv', staffInfoTemplateCsv()],
  staffOwn: () => ['自有团队工号表导入模板.csv', staffOwnTemplateCsv()],
  chnManager: () => ['渠道看管表导入模板.csv', chnManagerTemplateCsv()],
  selfTeam: () => ['自控队伍看管表导入模板.csv', selfTeamTemplateCsv()],
  areaContractor: () => ['包片商维度表导入模板.csv', areaContractorTemplateCsv()],
  region: () => ['区域汇总产能表导入模板.csv', regionCapacityTemplateCsv()],
  channel: () => ['渠道汇总产能表导入模板.csv', channelCapacityTemplateCsv()],
  staffCapacity: () => ['工号汇总产能表导入模板.csv', staffCapacityTemplateCsv()],
  regionDay: () => ['区域日产能表导入模板.csv', regionCapacityDailyTemplateCsv()],
  channelDay: () => ['渠道日产能表导入模板.csv', channelCapacityDailyTemplateCsv()],
  staffDay: () => ['工号日产能表导入模板.csv', staffCapacityDailyTemplateCsv()],
  target: () => ['产能目标表导入模板.csv', targetTemplateCsv(dashboard)],
  staffBroadbandTarget: () => ['营业员终端员-手宽月度目标表导入模板.csv', staffBroadbandTemplateCsv()],
  staffCategoryTarget: () => ['人员分类月度目标表导入模板.csv', staffCategoryTemplateCsv()],
  script: () => ['产品经典话术表导入模板.csv', scriptTemplateCsv(dashboard.products)]
}
const unifiedFileInput = ref(null)
const currentImportKey = ref('')
function handleDownloadTemplate(item) {
  if (user.isSuperAdmin !== true) return showToast('仅超级管理员可下载模板', 'warning')
  const getter = templateGetters[item.key]
  if (!getter) return showToast('该模板暂未提供下载', 'warning')
  try {
    const [filename, csvContent] = getter()
    downloadCsv(csvContent, filename)
    notifyUsageExport('数据导入')
  } catch (err) {
    showToast(err.message || '模板下载失败', 'error')
  }
}
const moduleCacheVersion=ref(0)
const installerRefreshVersion=ref(0)
const installerClearTarget=ref(''),installerClearing=ref(false)
function requestInstallerClear(kind){if(!user.isSuperAdmin||user.role==='installer'||!['orders','complaint'].includes(kind))return;installerClearTarget.value=kind}
async function confirmInstallerClear(){if(installerClearing.value||!installerClearTarget.value||!user.isSuperAdmin||user.role==='installer')return;const kind=installerClearTarget.value,sessionToken=token.value;installerClearing.value=true;try{const result=await clearInstallerData(kind,sessionToken,user.phone);if(sessionToken!==token.value)return;installerClearTarget.value='';installerRefreshVersion.value++;showToast(`已清除 ${result.cleared} 条工单，可重新导入最新数据`)}catch(e){showToast(e.message||'清除失败','error')}finally{installerClearing.value=false}}

const installerImportKey=kind=>({orders:'installerOrder',complaint:'installerComplaint',salary:'installerSalary'})[kind]
function installerImportItem(kind){return importConfig.flatMap(group=>group.items).find(item=>item.key===installerImportKey(kind))}
function importInstallerFromPage(kind){const item=installerImportItem(kind);if(item)triggerImport(item)}
function downloadInstallerTemplate(kind){if(!user.isSuperAdmin||user.role==='installer')return;const item=installerImportItem(kind);if(item)handleDownloadTemplate(item)}
function triggerImport(item) {
  if (user.isSuperAdmin !== true) return showToast('仅超级管理员可导入', 'warning')
  if (!item.parse) return showToast('该功能正在开发中', 'warning')
  currentImportKey.value = item.key
  if (unifiedFileInput.value) {
    unifiedFileInput.value.value = ''
    unifiedFileInput.value.click()
  }
}
async function handleUnifiedFileChange(event) {
  const file = event.target.files?.[0]
  if (!file) return
  const group = importConfig.find(g => g.items.some(i => i.key === currentImportKey.value))
  const item = group?.items.find(i => i.key === currentImportKey.value)
  if (!item) return
  if (item.key === 'target') return handleTargetFile(event)
  if (item.key === 'script') return handleScriptFile(event)
  if (loading.value) return
  if (file.size > 5 * 1024 * 1024) return showToast('文件过大，请控制在 5MB 以内', 'warning')
  loading.value = true
  loadingText.value = ''
  try {
    const installerKind=({installerOrder:'orders',installerComplaint:'complaint',installerSalary:'salary'})[item.key]
    const data = installerKind?await parseInstallerFile(file,installerKind):await parseExcelFile(file)
    let rows = item.parse(data)
    if(['installerOrder','installerComplaint','installerSalary'].includes(item.key)){
      const result=await importInstallerData(item.key==='installerOrder'?'orders':item.key==='installerComplaint'?'complaint':'salary',rows,token.value,user.phone,showImportProgress);handleImportResult(result);if(result.success>0)installerRefreshVersion.value++
    } else if (item.isCapacity) {
      rows = normalizeCapacityRows(rows)
      // 【新增逻辑】：为了兼容后端的统一入口，将日表Key转换为基础表Key
      let targetKey = item.key
      if (item.key === 'regionDay') targetKey = 'region'
      if (item.key === 'channelDay') targetKey = 'channel'
      if (item.key === 'staffDay') targetKey = 'staff'
      // 调用接口时，传入 isDaily 标识
      const batchSize = 200
      let imported = 0
      let unsent = 0
      const importErrors = []
      const totalBatches = Math.ceil(rows.length / batchSize)
      for (let start = 0; start < rows.length; start += batchSize) {
        const batch = rows.slice(start, start + batchSize)
        const batchNumber = Math.floor(start / batchSize) + 1
        showImportProgress(batchNumber, totalBatches)
        try {
          const batchResult = await importCapacity(targetKey, batch, token.value, item.isDaily === true, start > 0)
          imported += Number(batchResult?.success) || 0
          if (Number(batchResult?.failed) > 0 || batchResult?.errors?.length) {
            if (batchResult.errors?.length) importErrors.push(...batchResult.errors)
            else importErrors.push(`第 ${batchNumber} 批有记录写入失败`)
            unsent = rows.length - start - batch.length
            break
          }
        } catch (error) {
          importErrors.push(`第 ${batchNumber} 批请求失败：${error.message || '网关调用失败'}`)
          unsent = rows.length - start - batch.length
          break
        }
      }
      const result = { total: rows.length, success: imported, failed: rows.length - imported, errors: importErrors, mode: 'replace', interrupted: importErrors.length > 0 }
      if (unsent > 0) importErrors.push(`导入已停止，尚有 ${unsent} 条未发送；请检查数据后重新导入完整文件`)
      await refreshAfterImport()
      handleImportResult(result)
    } else {
      const result = await importRows(item.key, rows, token.value, user, showImportProgress)
      await refreshAfterImport()
      handleImportResult(result)
    }
  } catch (error) {
    showToast(error.message || `${item.label}导入失败`, 'error')
  } finally {
    loading.value = false
    loadingText.value = ''
  }
}
function handleImportResult(result) {
  if (result?.failed > 0) {
    const summary = result.interrupted
      ? `分批导入中断：已确认成功 ${result.success} 条，未成功或未确认 ${result.failed} 条`
      : `导入完成：成功 ${result.success} 条，失败 ${result.failed} 条`
    showToast(summary, 'warning')
    showImportErrors(summary, result.errors || [])
  } else {
    showToast(`导入成功，共 ${result.success} 条`)
  }
}
// ==================== 其他逻辑 ====================
const showSalesScriptLibrary = false
const scriptFileInput = ref(null)
const targetFileInput = ref(null)
const scriptProductId = ref('')
const scriptReturnStage = ref('monitor')
const scopeName = computed(() => user.role==='installer'?user.name:user.role === 'city' ? dashboard.organization.cityName : user.role === 'grid' ? user.gridName : user.branchName)
const roleLabel = computed(() => user.isSuperAdmin === true ? '超级管理员' : ({ city: '市公司', branch: '分公司', grid: '网格长', installer:'装维人员' })[user.role] || '')
const overviewLabel = computed(() => ({ city: '全市生产总览', branch: '分公司生产总览', grid: '网格生产总览' })[user.role] || '生产总览')
const selectedProduct = computed(() => dashboard.products.find(item => item.productId === selectedProductId.value))
const activeProduct = computed(() => dashboard.products.find(item => item.productId === (stage.value === 'monitor' ? monitorProductId.value : selectedProductId.value)))
const libraryScript = computed(() => dashboard.salesScripts.find(item => item.productId === scriptProductId.value))
const libraryProduct = computed(() => dashboard.products.find(item => item.productId === scriptProductId.value))
const selectedBranch = computed(() => dashboard.organization.branches.find(item => item.branchId === selectedBranchId.value))
const selectedGrid = computed(() => dashboard.organization.grids.find(item => item.gridId === selectedGridId.value))
const thresholdStep = computed(() => activeProduct.value?.productId === 'terminal' ? 0.1 : 1)
const cleanThreshold = computed(() => {
  const value = Math.max(0, Number(threshold.value) || 0)
  return Math.round(Math.floor(value / thresholdStep.value + 1e-9) * thresholdStep.value * 10) / 10
})
function aiScopeKey(type, id, channel = '') { 
  const c = channel || '全部类型'
  return `${type}::${id}::${c}` 
}
function aiEntry(type, id) { 
  const currentType = selectedChannelType.value || '全部类型'
  return aiAnalysis.byScope[aiScopeKey(type, id, currentType)] || null 
}
const aiAnalysis = reactive({ loading: false, error: '', byScope: {} })
const overviewAiScope=computed(()=>tvActive.value?tvOverviewScope.value:{level:user.role,id:user.role==='city'?'全市':user.role==='branch'?user.branchId:user.gridId})
const aiAnswerOverview=computed(()=>aiEntry(overviewAiScope.value.level,overviewAiScope.value.id)?.answer||'')
const aiUpdatedAtOverview=computed(()=>aiEntry(overviewAiScope.value.level,overviewAiScope.value.id)?.updatedAt||'')
const aiAnswerBranch = computed(() => selectedBranchId.value ? (aiEntry('branch', selectedBranchId.value)?.answer || '') : '')
const aiUpdatedAtBranch = computed(() => selectedBranchId.value ? (aiEntry('branch', selectedBranchId.value)?.updatedAt || '') : '')
const aiAnswerGrid = computed(() => selectedGridId.value ? (aiEntry('grid', selectedGridId.value)?.answer || '') : '')
const aiUpdatedAtGrid = computed(() => selectedGridId.value ? (aiEntry('grid', selectedGridId.value)?.updatedAt || '') : '')
async function loadAiAnalysis(statDate) {
  const requestToken=token.value,attempt=sessionVersion
  aiAnalysis.loading = true
  aiAnalysis.error = ''
  try {
    const data = await fetchAiAnalysis({ statDate: selectedCapacityClock.value.statDate || statDate, phone: user.phone, channelType: selectedChannelType.value || '' }, token.value)
    if(requestToken!==token.value || attempt!==sessionVersion)return
    const map = {}
    for (const row of (data?.rows || [])) {
      map[aiScopeKey(row.scopeType, row.scopeId, row.channelType)] = { answer: row.answer || '', updatedAt: row.updatedAt || '' }
    }
    aiAnalysis.byScope = map
  } catch (e) {
    if(requestToken===token.value && attempt===sessionVersion)aiAnalysis.error = e.message || 'AI 分析读取失败'
  } finally {
    if(requestToken===token.value && attempt===sessionVersion)aiAnalysis.loading = false
  }
}
function metric(productId, gridIds, scope = null) {
  return buildCapacityMetric(dashboard, productId, gridIds, selectedChannelType.value, scope)
}
function gridsOf(branchId) { return dashboard.organization.grids.filter(item => item.branchId === branchId).map(item => item.gridId) }
const scopeGridIds = computed(() => user.role === 'city' ? dashboard.organization.grids.map(item => item.gridId) : user.role === 'grid' ? [user.gridId] : gridsOf(user.branchId))
const capacityCutoffLabel=computed(()=>dailyDate(selectedCapacityClock.value)!==selectedCapacityClock.value.statDate ? `日数据截至 ${dailyLabel(selectedCapacityClock.value)} · 月数据截至 ${selectedCapacityClock.value.statDate || '暂无'}` : `数据截止 ${dailyLabel(selectedCapacityClock.value)}`)
const overview = computed(() => dashboard.products.map(item => ({ ...item, ...metric(item.productId, scopeGridIds.value, { level: user.role, id: user.role === 'grid' ? user.gridId : user.branchId }) })))
const tvOverviewBranchId=ref(''),tvOverviewGridId=ref('')
const tvOverviewBranches=computed(()=>productionDrillBranches(dashboard.organization.branches).filter(b=>user.role==='city'||b.branchId===user.branchId))
const tvOverviewEffectiveBranch=computed(()=>user.role==='city'?(tvOverviewBranches.value.some(b=>b.branchId===tvOverviewBranchId.value)?tvOverviewBranchId.value:''):user.branchId||'')
const tvOverviewGrids=computed(()=>tvOverviewBranches.value.filter(b=>!tvOverviewEffectiveBranch.value||b.branchId===tvOverviewEffectiveBranch.value).flatMap(b=>productionDrillGrids(dashboard.organization,b.branchId)).filter(g=>user.role!=='grid'||g.gridId===user.gridId))
const tvOverviewScope=computed(()=>{
 const branchId=tvOverviewEffectiveBranch.value
 const gridId=user.role==='grid'?user.gridId:tvOverviewGrids.value.some(g=>g.gridId===tvOverviewGridId.value)?tvOverviewGridId.value:''
 const grid=tvOverviewGrids.value.find(g=>g.gridId===gridId)
 if(gridId)return {level:'grid',id:gridId,gridId,branchId:grid?.branchId||branchId,label:grid?.gridName||user.gridName||'本网格',gridIds:[gridId]}
 if(branchId)return {level:'branch',id:branchId,branchId,gridId:'',label:tvOverviewBranches.value.find(b=>b.branchId===branchId)?.branchName||user.branchName,gridIds:gridsOf(branchId)}
 return {level:'city',id:'全市',branchId:'',gridId:'',label:dashboard.organization.cityName||'中山市',gridIds:scopeGridIds.value}
})
function changeTvOverviewBranch(id){tvOverviewBranchId.value=id;tvOverviewGridId.value=''}
function changeTvOverviewGrid(id){const grid=tvOverviewGrids.value.find(g=>g.gridId===id);if(user.role==='city'&&grid)tvOverviewBranchId.value=grid.branchId;tvOverviewGridId.value=id}
function tvCityMetric(productId){
 // A restricted account must never turn its partial regional rows into a city total.
 const citySource=user.role==='city'||(dashboard.regionRows?.some(r=>r.level==='city'&&r.productId===productId)&&dashboard.targets.some(t=>t.productId===productId&&t.gridId==='全市::全市')&&!selectedChannelType.value)
 return citySource?metric(productId,scopeGridIds.value,{level:'city',id:'全市'}):null
}
const tvOverviewItems=computed(()=>dashboard.products.filter(p=>['newNumbers','plan119','homeBroadband'].includes(p.productId)).map(p=>({...p,...metric(p.productId,tvOverviewScope.value.gridIds,{level:tvOverviewScope.value.level,id:tvOverviewScope.value.id}),cityComparison:tvCityMetric(p.productId)})))
function tvRegionRows(productId){
 const scope=tvOverviewScope.value
 if(scope.gridId){const grid=tvOverviewGrids.value.find(g=>g.gridId===scope.gridId);return [{id:scope.gridId,name:grid?.gridName||scope.label,...metric(productId,[scope.gridId],{level:'grid',id:scope.gridId})}]}
 return scope.branchId
  ? productionDrillGrids(dashboard.organization,scope.branchId).map(g=>({id:g.gridId,name:g.gridName,...metric(productId,[g.gridId],{level:'grid',id:g.gridId})}))
  : tvOverviewBranches.value.map(b=>({id:b.branchId,name:b.branchName,...metric(productId,gridsOf(b.branchId),{level:'branch',id:b.branchId})}))
}
const tvComparisonGroups=computed(()=>dashboard.products.filter(p=>['newNumbers','plan119','homeBroadband'].includes(p.productId)).map(p=>({...p,rows:tvRegionRows(p.productId),baseline:tvCityMetric(p.productId)})))

const cityMetric = computed(() => metric(selectedProductId.value, scopeGridIds.value, { level: 'city' }))
const branchMetric = computed(() => metric(selectedProductId.value, gridsOf(selectedBranchId.value), { level: 'branch', id: selectedBranchId.value }))
const branchMetrics = computed(() => productionDrillBranches(dashboard.organization.branches).map(item => ({ ...item, ...metric(selectedProductId.value, gridsOf(item.branchId), { level:'branch', id:item.branchId }) })))
const gridMetrics = computed(() => productionDrillGrids(dashboard.organization,selectedBranchId.value).map(item => ({ ...item, ...metric(selectedProductId.value, [item.gridId], { level: 'grid', id: item.gridId }) })))
const monitorBranches = computed(() => monitorBranchOptions(dashboard.organization.branches))
const monitorGrids = computed(() => dashboard.organization.grids.filter(item => !monitorBranchId.value || item.branchId === monitorBranchId.value))
const monitorGridIds = computed(() => monitorGridId.value ? [monitorGridId.value] : monitorGrids.value.map(item => item.gridId))
const monitorScopeLabel = computed(() => monitorGridId.value ? gridName(monitorGridId.value) : monitorBranchId.value ? dashboard.organization.branches.find(item => item.branchId === monitorBranchId.value)?.branchName : scopeName.value)

const alertCutoffLabel=computed(()=>{const clock=capacityClock(alertResult.value||dashboard,['people','tail'].includes(tab.value)?'直销队伍':'三星+渠道');return !isChangeAlert.value&&alertPeriod.value==='day'?dailyLabel(clock):clock.statDate||'暂无'})
const lowPeople = computed(() => alertResult.value?.people || [])
const lowChannels = computed(() => alertResult.value?.channels || [])

const alertCategories = computed(() => [
  { id: 'people', label: '直销人员', count: alertResult.value ? lowPeople.value.length : null },
  { id: 'halls', label: '营业厅', count: alertResult.value ? lowChannels.value.filter(item => item.channelType === '营业厅').length : null },
  { id: 'stars', label: '3星+渠道', count: alertResult.value ? lowChannels.value.filter(item => item.channelType === '三星+渠道').length : null },
  { id: 'tail', label: '末梢渠道', count: alertResult.value ? lowChannels.value.filter(item => item.channelType === '末梢渠道').length : null }
].map(category => {
  const value = alertResult.value?.totals?.[category.id]
  const total = typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
  return { ...category, total, rate: total !== null && total > 0 && category.count <= total ? Math.round(category.count / total * 1000) / 10 : null }
}))
const displayedChannels = computed(() => lowChannels.value.filter(item => item.channelType === ({ stars: '三星+渠道', tail: '末梢渠道', halls: '营业厅' })[tab.value]))
function selectAlertCategory(id) { tab.value = id; selectedChannel.value = '' }
function displayNumber(value) { return Number(value || 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 }) }
function productIcon(id) { return ({ newNumbers: 'contact', plan119: 'gift', terminal: 'smartphone', homeBroadband: 'house', gigabit: 'wifi' })[id] || 'chart-no-axes-combined' }
function gridName(id) { return dashboard.organization.grids.find(item => item.gridId === id)?.gridName || '' }
function branchName(id) { return dashboard.organization.branches.find(item => item.branchId === id)?.branchName || '分公司未提供' }
const installerNavigation=ref({orders:null,salary:null})
const installerModule=computed(()=>stage.value==='installerOrders'?'orders':'salary')
function openInstaller(kind){stage.value=kind==='orders'?'installerOrders':'installerSalary';scrollTop()}
watch(stage,value=>{if(user.role==='installer'&&!['workbench','installerOrders','installerSalary'].includes(value))stage.value='workbench'},{flush:'sync'})
const rolloutNavigation = ref(null)
const broadbandNavigation = ref(null)
const teamNavigation = ref(null)
function navigationSnapshot() {
 return {stage:stage.value,installer:installerNavigation.value,product:selectedProductId.value,branch:selectedBranchId.value,grid:selectedGridId.value,
  channel:selectedChannel.value,channelType:selectedChannelType.value,tab:tab.value,alertMode:alertMode.value,
  monitorBranch:monitorBranchId.value,monitorGrid:monitorGridId.value,monitorProduct:monitorProductId.value,
  period:alertPeriod.value,threshold:threshold.value,declineRate:declineRate.value,declineValue:declineValue.value,
  overviewPeriod:overviewPeriod.value,tvOverviewBranch:tvOverviewBranchId.value,tvOverviewGrid:tvOverviewGridId.value,rollout:rolloutNavigation.value,broadband:broadbandNavigation.value,teamControl:teamNavigation.value}
}
function navigationKey(state) {
 // 装维模块的历史层级只按「页面位置」划分：stage + view + recordId + group。
 // month/branch/town/query/tab/orderType 都只是列表筛选，不写入 key——尤其 month 会在
 // bootstrap 时由空值填成当月，若纳入 key 会多 commit 一条同页面历史，导致「返回」只刷新当前页。
 if(state.stage==='installerOrders'||state.stage==='installerSalary'){const v=state.installer?.[state.stage==='installerOrders'?'orders':'salary']||{};return JSON.stringify([state.stage,v.view||'list',v.view==='list'?'':v.recordId||'',['group','history'].includes(v.view)?v.group||'':''])}
 if(state.stage==='rollout'){const r=state.rollout||{};return JSON.stringify(['rollout',r.branch||'',r.grid||''])}
 if(state.stage==='warnings'){const t=state.teamControl||{};return JSON.stringify(['warnings',t.team||'',t.managerCode||'',t.branchId||'',t.gridId||''])}
 if(state.stage==='broadband'){
  const b=state.broadband||{view:'overview'}
  return JSON.stringify(['broadband',b.view||'overview',b.view==='overview'?'':b.categoryId||'',b.view==='overview'?'':b.branch||'',b.view==='overview'?'':b.grid||''])
 }
 return JSON.stringify([state.stage,['branches','grids','alerts'].includes(state.stage)?state.product:'',
  ['grids','alerts'].includes(state.stage)?state.branch:'',state.stage==='alerts'?state.grid:'',state.stage==='monitor'?state.alertMode:''])
}
const browserNavigation=createBrowserNavigation({onExitHint:()=>showToast('再返回一次退出','warning'),restore:async state=>{
 if(page.value!=='dashboard')return
 if(!['workbench','overview','branches','grids','alerts','warnings','monitor','search','broadband','rollout','imports','scripts','campus','installerOrders','installerSalary'].includes(state.stage) || (state.stage==='imports' && !user.isSuperAdmin))state={stage:'workbench'}
 if(user.role==='installer'&&!['workbench','installerOrders','installerSalary'].includes(state.stage))state={stage:'workbench'}
 if(state.stage==='alerts')state={...state,stage:user.role==='grid'?'overview':'grids',grid:'',channel:''}
 if(state.stage==='installerOrders'||state.stage==='installerSalary'){const kind=state.stage==='installerOrders'?'orders':'salary';installerNavigation.value[kind]=state.installer?.[kind]||null}
 selectedProductId.value=state.product||'';selectedBranchId.value=state.branch||'';selectedGridId.value=state.grid||''
 selectedChannel.value=state.stage==='alerts'?'':state.channel||'';selectedChannelType.value=state.channelType||'';tab.value=state.tab||'people'
 alertMode.value=state.alertMode||'low';monitorBranchId.value=state.monitorBranch||'';monitorGridId.value=state.monitorGrid||'';monitorProductId.value=state.monitorProduct||''
 alertPeriod.value=state.period||'month';threshold.value=state.threshold??1;declineRate.value=state.declineRate??30;declineValue.value=state.declineValue??5
 tvOverviewBranchId.value=state.tvOverviewBranch||'';tvOverviewGridId.value=state.tvOverviewGrid||'';if(state.stage==='rollout')rolloutNavigation.value=state.rollout||null;overviewPeriod.value=state.overviewPeriod||'day';if(state.stage==='broadband')broadbandNavigation.value=state.broadband||null;if(state.stage==='warnings')teamNavigation.value=state.teamControl||null;stage.value=state.stage
 await nextTick();window.scrollTo(0,0)
}})
provide('wgsc-browser-navigation',{back:()=>browserNavigation.back()})
let removeSwipeBack
onMounted(()=>{removeSwipeBack=installSwipeBack({target:document,canGoBack:()=>page.value==='dashboard' && browserNavigation.canGoBack(),back:()=>browserNavigation.back(),routeKey:()=>browserNavigation.entryKey})})
onUnmounted(()=>removeSwipeBack?.())
watch(page,value=>{
 if(value==='dashboard'){const state=navigationSnapshot();browserNavigation.start(state,navigationKey(state))}
 else browserNavigation.reset()
},{flush:'post'})
watch(()=>JSON.stringify(navigationSnapshot()),()=>{
 if(page.value==='dashboard' && !browserNavigation.restoring){const state=navigationSnapshot();browserNavigation.commit(state,navigationKey(state))}
},{flush:'post'})
onUnmounted(()=>browserNavigation.dispose())
function scrollTop() { window.scrollTo(0, 0) }
function goWorkbench() { stage.value = 'workbench'; scrollTop() }
function goOverview() { tvOverviewBranchId.value='';tvOverviewGridId.value='';overviewPeriod.value='day';stage.value = 'overview'; selectedProductId.value = ''; selectedBranchId.value = ''; selectedGridId.value = ''; scrollTop() }
function goProduct() { stage.value = user.role === 'city' ? 'branches' : user.role === 'branch' ? 'grids' : 'overview'; selectedBranchId.value = user.role === 'city' ? '' : user.branchId; selectedGridId.value = ''; scrollTop() }
function goBranch() { stage.value = 'grids'; selectedGridId.value = ''; scrollTop() }
function openProduct(id) { if(user.role === 'grid')return;selectedProductId.value = id; selectedBranchId.value = user.role === 'city' ? '' : user.branchId; selectedGridId.value = user.role === 'grid' ? user.gridId : ''; selectedChannel.value = ''; threshold.value = 1; tab.value = 'people'; stage.value = user.role === 'city' ? 'branches' : 'grids'; scrollTop() }
function openBranch(id) { selectedBranchId.value = id; stage.value = 'grids'; scrollTop() }
function openMonitor() { stage.value = 'warnings'; scrollTop() }
function openAlertMonitor(mode) { alertMode.value = mode; monitorBranchId.value = user.role === 'city' ? '' : user.branchId; monitorGridId.value = user.role === 'grid' ? user.gridId : ''; monitorProductId.value = dashboard.products[0]?.productId || ''; selectedChannel.value = ''; threshold.value = 1; tab.value = 'people'; stage.value = 'monitor'; scrollTop() }
function openCampus() { stage.value = 'campus'; scrollTop() }
function openSearch() { stage.value = 'search'; scrollTop() }
function openRollout() { stage.value='rollout';scrollTop() }
function openBroadband() { stage.value = 'broadband'; scrollTop() }
function openImports() { if (user.isSuperAdmin !== true) return showToast('仅超级管理员可导入数据', 'warning'); stage.value = 'imports'; scrollTop() }
function openScriptLibrary() { scriptReturnStage.value = stage.value; scriptProductId.value = activeProduct.value?.productId || dashboard.products[0]?.productId || ''; stage.value = 'scripts'; scrollTop() }
function returnFromScripts() { stage.value = scriptReturnStage.value; scrollTop() }
function onMonitorBranchChange() { monitorGridId.value = ''; selectedChannel.value = '' }
function onMonitorProductChange() { threshold.value = 1; selectedChannel.value = ''; tab.value = 'people' }
function adjustThreshold(direction) { threshold.value = Math.round((cleanThreshold.value + direction * thresholdStep.value) * 10) / 10; if (threshold.value < 0) threshold.value = 0 }
async function loadAlerts() {
  const id = ++alertSequence
  alertResult.value = null
  alertSnapshot.value = null
  alertLoading.value = false; alertError.value = ''
  if (!['monitor', 'alerts'].includes(stage.value) || !activeProduct.value) return
  alertLoading.value = true
  try {
    const params = { declineRate: declineRate.value, declineValue: declineValue.value, phone: user.phone, productId: activeProduct.value.productId, gridIds: [...(stage.value === 'monitor' ? monitorGridIds.value : [selectedGridId.value])], threshold: cleanThreshold.value, period: alertPeriod.value, channel: stage.value === 'alerts' ? '' : selectedChannel.value }
    const snapshot = { ...params, product: { ...activeProduct.value }, kind: isChangeAlert.value ? 'change' : 'low', scope: stage.value === 'monitor' ? monitorScopeLabel.value : selectedGrid.value?.gridName }
    const data = await (isChangeAlert.value ? fetchChangeAlerts : fetchAlerts)(params, token.value)
    if (id === alertSequence) { alertResult.value = data; alertSnapshot.value = snapshot }
  } catch (error) { if (id === alertSequence) { alertError.value = error.message || '预警查询失败'; showToast(alertError.value, 'error') } }
  finally { if (id === alertSequence) alertLoading.value = false }
}
watch([stage, alertMode, declineRate, declineValue, monitorBranchId, monitorGridId, monitorProductId, selectedGridId, selectedProductId, cleanThreshold, alertPeriod, selectedChannel], loadAlerts)
watch(selectedChannelType, () => {
  if (dashboard.statDate) loadAiAnalysis(dashboard.statDate)
})
async function applyFilters() { await loadAlerts(); document.querySelector('.alert-summary')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
async function exportAlerts() {
  if (exportBusy.value || alertLoading.value || !alertResult.value || !alertSnapshot.value) return
  exportBusy.value = true
  const sequence = alertSequence, sessionToken = token.value
  try {
    const model = buildAlertExport({ data: dashboard, result: alertResult.value, product: alertSnapshot.value.product, filters: alertSnapshot.value, demo: isMock })
    await ensureXlsx()
    if (sequence !== alertSequence || sessionToken !== token.value || page.value === 'login') throw new Error('筛选或登录状态已变化，请重新导出')
    await window.XLSX.writeFile(createAlertWorkbook(window.XLSX, model), model.filename, { compression: true })
    notifyUsageExport('低产预警')
    showToast(`已导出 ${model.rows.length - 1} 条预警`, 'success')
  } catch (error) { showToast(error.message || '导出失败', 'error') }
  finally { exportBusy.value = false }
}
const searchQuery = params => queryCapacity({ ...params, phone: user.phone }, token.value)
async function restoreSavedSession() {
 const attempt=++sessionVersion;sessionChecking.value=true
 const params=new URLSearchParams(location.search),callbackToken=params.get('token')||'',wechatCode=/MicroMessenger/i.test(navigator.userAgent)?params.get('code')||'':''
 const saved=sessionStore.read(),candidate=callbackToken?{token:callbackToken}:saved
 loginPhone.value=params.get('phone')||params.get('mobile')||''
 if(callbackToken || wechatCode){const url=new URL(location.href);url.searchParams.delete('token');url.searchParams.delete('phone');url.searchParams.delete('mobile');if(wechatCode){url.searchParams.delete('code');url.searchParams.delete('state')}history.replaceState(null,'',url)}
 try{
  let identity
  if(wechatCode && !isMock)identity=await loginWithWechatCode(wechatCode)
  else if(candidate?.token){
   token.value=candidate.token
   if(isMock){if(candidate.token!=='mock-token')throw Object.assign(new Error('登录已过期'),{code:'00008'});identity={token:candidate.token,mobile:candidate.mobile||loginPhone.value}}
   else identity={token:candidate.token,mobile:(await getMobileByToken(candidate.token)).mobile}
  }else return
  if(attempt!==sessionVersion)throw cancelledSession()
  await completeLogin(identity,attempt,{login:Boolean(callbackToken||wechatCode)})
 }catch(error){
  if(error.cancelled || attempt!==sessionVersion)return
  token.value='';page.value='login'
  if(isExpiredSessionError(error)){sessionStore.clear();authFeedback.value='登录已过期，请重新登录'}
  else authFeedback.value=error.message||'暂时无法验证登录状态，请稍后刷新重试'
 }finally{sessionChecking.value=false}
}
function resetLocalSession(clearStored=true) {
 void usageTracker.flush()
 usageTracker.reset();lastUsageModule=''
 clearTeamControlCache()
 sessionVersion++;if(clearStored)sessionStore.clear();sessionChecking.value=false;token.value='';page.value='login';stage.value='workbench'
 loginPhone.value='';loginCode.value='';agreedToTerms.value=false;clearInterval(codeTimer);codeCountdown.value=0
 alertSequence++;alertResult.value=null;alertSnapshot.value=null;alertLoading.value=false;alertError.value=''
 aiAnalysis.byScope={};aiAnalysis.error='';aiAnalysis.loading=false
 tvOverviewBranchId.value='';tvOverviewGridId.value='';selectedProductId.value='';selectedBranchId.value='';selectedGridId.value='';selectedChannel.value='';selectedChannelType.value='';broadbandNavigation.value=null;rolloutNavigation.value=null;teamNavigation.value=null
 installerNavigation.value={orders:null,salary:null}
 Object.assign(user,{name:'',phone:'',role:'',branchId:'',branchName:'',gridId:'',gridName:'',cityName:'',isSuperAdmin:false})
 Object.assign(dashboard,{organization:{cityName:'',branches:[],grids:[]},statDate:'',missingCapacityIsZero:false,dailyStatDate:undefined,dailyStatHour:'',rows:[],dailyRows:[],targets:[],products:[],sourceDates:undefined,sourceBatches:undefined,regionRows:undefined,periodRows:[],salesScripts:[]})
}
function expireSession(event) {
 if(event?.requestToken && event.requestToken!==token.value)return
 resetLocalSession();showToast('登录已过期，请重新认证','warning')
}
async function handleLogout() {
 if(logoutBusy.value)return
 const currentToken=token.value;logoutBusy.value=true;resetLocalSession();sessionChecking.value=true
 try{await logoutSession(currentToken);showToast('已登出','success')}
 catch(error){showToast(isExpiredSessionError(error)?'已登出':'本机已登出，平台注销暂未确认','warning')}
 finally{logoutBusy.value=false;sessionChecking.value=false}
}
async function validateVisibleSession() {
 if(document.visibilityState==='hidden' || page.value!=='dashboard' || !token.value || sessionValidation)return
 const currentToken=token.value,attempt=sessionVersion
 sessionValidation=(async()=>{try{
  if(!isMock)await getMobileByToken(currentToken)
  const saved=sessionStore.read();if(persistentStorage && (!saved || saved.token!==currentToken)){if(attempt===sessionVersion)resetLocalSession(false)}
 }catch(error){if(attempt===sessionVersion && isExpiredSessionError(error))expireSession({requestToken:currentToken})}finally{sessionValidation=null}})()
 await sessionValidation
}
function onSessionStorage(event){if(event.key===sessionStore.key && !event.newValue && page.value==='dashboard')resetLocalSession(false)}
function onPageShow(event){if(event.persisted)validateVisibleSession()}
onMounted(async()=>{window.addEventListener('handle2-auth-expired',expireSession);window.addEventListener('storage',onSessionStorage);window.addEventListener('pageshow',onPageShow);document.addEventListener('visibilitychange',validateVisibleSession);await restoreSavedSession()})
onUnmounted(()=>{window.removeEventListener('handle2-auth-expired',expireSession);window.removeEventListener('storage',onSessionStorage);window.removeEventListener('pageshow',onPageShow);document.removeEventListener('visibilitychange',validateVisibleSession);clearInterval(codeTimer)})
watch(loginPhone,()=>{authFeedback.value='';loginCode.value=''})
async function handleLogin() {
  if (loading.value || codeSending.value) return
  if (!agreedToTerms.value) return showToast('请先同意登录协议', 'warning')
  if (!/^1\d{10}$/.test(loginPhone.value)) return showToast('请输入正确的11位手机号', 'warning')
  loading.value = true
  authFeedback.value = ''
  try {
    const phone = loginPhone.value
    let identity
    if (token.value && !isMock) {
      identity = { mobile: (await getMobileByToken(token.value)).mobile, token: token.value }
    }
    else {
      identity = await loginWithCode(phone, loginCode.value)
    }
    await completeLogin(identity)
  } catch (error) { if(error.cancelled)return;token.value = ''; authFeedback.value = error.message || '登录失败'; showToast(authFeedback.value, 'error') } finally { loading.value = false }
}
async function completeLogin(identity,attempt=++sessionVersion,usage={login:true}) {
  if (!/^1\d{10}$/.test(identity.mobile) || !identity.token) throw new Error('认证未返回有效手机号或token')
  token.value = identity.token
  const permission = await fetchPermission(identity.mobile, identity.token)
  if(attempt!==sessionVersion)throw cancelledSession()
  if (!permission || !['city', 'branch', 'grid','installer'].includes(permission.role) || (['branch','grid'].includes(permission.role) && !permission.branchId) || (permission.role==='installer'&&!permission.name?.trim()) || (permission.role === 'grid' && !permission.gridId)) throw Object.assign(new Error('该手机号暂无查看权限'),{code:'SESSION_PERMISSION'})
  Object.assign(user, { isSuperAdmin: false }, permission)
  if(user.role==='installer'){user.isSuperAdmin=false;leaveTv()}
  usageTracker.start({token:identity.token,user,login:usage.login})
  // Flush independently so a slow business dashboard cannot hide an authenticated login.
  void usageTracker.flush()
  await loadDashboard()
  if(attempt!==sessionVersion)throw cancelledSession()
  sessionStore.save(identity)
  goWorkbench()
  page.value = 'dashboard'
  authFeedback.value = ''; loginCode.value = ''; codeCountdown.value = 0; clearInterval(codeTimer)
}
async function loadDashboard() {
  const requestToken=token.value,attempt=sessionVersion
  if(user.role==='installer'){
    const meta=await fetchInstallerMeta({phone:user.phone},requestToken)
    if(requestToken!==token.value||attempt!==sessionVersion)throw cancelledSession()
    dashboard.organization=meta.organization;dashboard.products=[];dashboard.rows=[];dashboard.dailyRows=[];dashboard.targets=[];dashboard.regionRows=undefined;dashboard.periodRows=[];dashboard.statDate='';dashboard.dailyStatDate='';dashboard.dailyStatHour='';dashboard.salesScripts=[]
    Object.assign(user,meta.permission,{isSuperAdmin:false});return
  }
  const data = await fetchDashboard({ phone: user.phone }, token.value)
  if(requestToken!==token.value || attempt!==sessionVersion)throw cancelledSession()
  dashboard.organization = data.organization || { cityName: '', branches: [], grids: [] }
  dashboard.sourceDates = data.sourceDates
  dashboard.sourceBatches = data.sourceBatches
  dashboard.statDate = data.statDate || ''
  dashboard.dailyStatDate = data.dailyStatDate ?? data.statDate ?? ''
  dashboard.dailyStatHour = data.dailyStatHour ?? ''
  dashboard.missingCapacityIsZero = data.missingCapacityIsZero === true
  dashboard.products = data.products || []
  dashboard.targets = data.targets || []
  dashboard.rows = data.rows || []
  dashboard.dailyRows = data.dailyRows || []
  dashboard.salesScripts = data.salesScripts || []
  dashboard.regionRows = data.regionRows
  dashboard.periodRows = data.periodRows || []
  if (data.permission) Object.assign(user, data.permission)
  if (data.warnings?.length) showToast(data.warnings.join('；'), 'warning')
  await loadAlerts()
  await loadAiAnalysis(dashboard.statDate)
}
async function handleSaveSalesScript(script) {
  loading.value = true
  try {
    if (user.isSuperAdmin !== true) throw new Error('仅超级管理员可维护话术')
    await saveSalesScript(script, user, token.value)
    await loadDashboard()
    showToast('话术已保存，更新时间已记录')
  } catch (error) { showToast(error.message || '话术保存失败', 'error') }
  finally { loading.value = false }
}
async function refreshDashboard() { loading.value = true; try { await loadDashboard();moduleCacheVersion.value++;installerRefreshVersion.value++;clearTeamControlCache(); showToast('数据已刷新') } catch (error) { showToast(error.message || '刷新失败', 'error') } finally { loading.value = false } }
async function refreshAfterImport() { try { await loadDashboard();moduleCacheVersion.value++;clearTeamControlCache() } catch (error) { showImportErrors('导入后的看板暂未就绪', [error.message || '请完成同日三张产能导入后刷新']) } }
async function sendCode() {
  if (loading.value || codeSending.value || codeCountdown.value > 0) return
  if (!agreedToTerms.value) return showToast('请先同意登录协议', 'warning')
  if (!/^1\d{10}$/.test(loginPhone.value)) return showToast('请先输入正确的手机号', 'warning')
  const phone = loginPhone.value
  codeSending.value = true
  authFeedback.value = '正在校验权限并请求验证码，请稍候…'
  try {
    await sendLoginCode(phone)
    if (phone !== loginPhone.value) return showToast('手机号已变更，请重新获取验证码', 'warning')
    if (isMock) loginCode.value = '123456'
    codeCountdown.value = 60
    clearInterval(codeTimer)
    codeTimer = setInterval(() => { if (--codeCountdown.value <= 0) clearInterval(codeTimer) }, 1000)
    authFeedback.value = isMock ? '模拟验证码：123456' : ''
    showToast(isMock ? '模拟验证码：123456' : '验证码请求已提交')
  } catch (error) { authFeedback.value = error.message || '验证码发送失败'; showToast(authFeedback.value, 'error') }
  finally { codeSending.value = false }
}
async function oneClickLogin() {
  if (loading.value || codeSending.value) return
  if (!agreedToTerms.value) return showToast('请先同意登录协议', 'warning')
  loading.value = true
  try { await completeLogin(await loginWithOneClick()) }
  catch (error) { if(error.cancelled)return;token.value = ''; showToast(error.message || '一键登录失败，请使用短信登录', 'error') }
  finally { loading.value = false }
}
// ==================== 特殊文件的导入处理 ====================
async function handleTargetFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  try {
    if (user.isSuperAdmin !== true) throw new Error('仅超级管理员可导入目标')
    const rows = await parseTargetFile(file, dashboard)
    loading.value = true
    loadingText.value = ''
    const result = await importTargets(rows, user, token.value, showImportProgress)
    await loadDashboard()
    if (result.failed) throw new Error(`成功 ${result.success || 0} 条，失败 ${result.failed} 条：${(result.errors || []).join('；')}`)
    showToast(`已导入 ${result.imported ?? rows.length} 条目标`)
  } catch (error) {
    showToast(error.message || '导入失败', 'error')
  } finally {
    loading.value = false
    loadingText.value = ''
  }
}
async function handleScriptFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  loading.value = true
  try {
    if (user.isSuperAdmin !== true) throw new Error('仅超级管理员可导入话术')
    if (!/\.csv$/i.test(file.name)) throw new Error('请导入CSV格式话术模板')
    if (file.size > 200000) throw new Error('文件大小不能超过200KB')
    const rows = validateScriptImport(parseCsv((await file.text()).replace(/^\ufeff/, '')), dashboard.products)
    loadingText.value = ''
    const result = await importSalesScripts(rows, user, token.value, showImportProgress)
    await loadDashboard()
    showToast(`已导入 ${result.imported} 条话术`)
  } catch (error) { showToast(error.message || '话术导入失败', 'error') }
  finally { loading.value = false; loadingText.value = '' }
}
function formatTime(val) {
  if (!val) return ''
  if (typeof val === 'number' || /^\d+$/.test(val)) {
    const d = new Date(Number(val))
    const pad = n => n < 10 ? '0' + n : n
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
  }
  return String(val).slice(0, 16)
}
function showImportErrors(title, errors) {
  const list = Array.isArray(errors) ? errors : []
  const MAX_SHOW = 100
  const shown = list.slice(0, MAX_SHOW)
  if (list.length > MAX_SHOW) shown.push(`…… 以及其余 ${list.length - MAX_SHOW} 条错误，建议分批处理`)
  importErrorTitle.value = title
  importErrorList.value = shown
  importErrorVisible.value = true
}
function showToast(message, type = 'success') { toast.message = message; toast.type = type; toast.show = true; clearTimeout(showToast.timer); showToast.timer = setTimeout(() => { toast.show = false }, 3000) }
</script>
<style scoped>
.login-card .network-guide{margin:20px 0 0;padding-top:15px;border-top:1px solid #e7eff8;display:grid;gap:12px;font-family:inherit;}
.network-guide-row{display:flex;align-items:center;gap:9px;color:#71849c;font-size:12px;line-height:1.5;}
.network-guide-row svg{width:17px;height:17px;flex:none;fill:none;stroke:#7196c5;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;}
.network-guide-row .network-type{color:#536e90;font-size:12px;min-width:92px;font-weight:500;}
.network-guide-row .network-action{margin-left:auto;text-align:right;}
.network-guide-row strong{font-weight:700;color:#266fde;}
</style>
