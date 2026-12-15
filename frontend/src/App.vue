<script setup lang="ts">
import { computed, onMounted, ref } from "vue";

type TabKey = "combos" | "activities" | "stages" | "services";

interface Difficulty {
  min: number;
  max: number;
}

// Minimal typing for the fields this page reads; full material field
// typing belongs to the shared-material structure work (T01).
interface MaterialItem {
  id?: number;
  code?: string;
  name: string;
  stage_codes?: string[];
  difficulty?: Difficulty;
  scenario?: string;
  direction_name?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

const tabs: { key: TabKey; label: string }[] = [
  { key: "combos", label: "活動組合" },
  { key: "activities", label: "活動" },
  { key: "stages", label: "成長階段" },
  { key: "services", label: "可搭配服務" },
];
const tab = ref<TabKey>("combos");
const apiKey = ref(localStorage.getItem("pap_api_key") || "");
const data = ref<Record<TabKey, MaterialItem[]>>({ combos: [], activities: [], stages: [], services: [] });
const version = ref("");
const error = ref("");
const query = ref("");
const stageFilter = ref("");
const selected = ref<MaterialItem | null>(null);

const stars = (d?: Difficulty) => (d ? "★".repeat(d.min) + (d.max > d.min ? "–" + "★".repeat(d.max) : "") : "");
const stageCodes = computed(() => data.value.stages.map((s) => s.code ?? ""));

const visible = computed(() => {
  let items = data.value[tab.value];
  if (stageFilter.value && tab.value !== "stages" && tab.value !== "services") {
    items = items.filter((i) => (i.stage_codes || []).includes(stageFilter.value));
  }
  if (query.value) {
    const q = query.value.toLowerCase();
    items = items.filter((i) => JSON.stringify(i).toLowerCase().includes(q));
  }
  return items;
});

async function load() {
  error.value = "";
  localStorage.setItem("pap_api_key", apiKey.value);
  try {
    for (const t of tabs) {
      const res = await fetch(`/api/v1/${t.key}`, {
        headers: { Authorization: `Bearer ${apiKey.value}` },
      });
      if (!res.ok) throw new Error(`${t.key}: HTTP ${res.status}（請確認 API key）`);
      const body = (await res.json()) as { results: MaterialItem[]; version: string };
      data.value[t.key] = body.results;
      version.value = body.version;
    }
    selected.value = data.value.combos[4] || data.value.combos[0] || null;
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
  }
}

onMounted(() => { if (apiKey.value) load(); });
</script>

<template>
  <header>
    <h1>親子活動平台</h1>
    <div class="sub">共享教材：線上引導・線下實作型切片<span v-if="version">（教材版本 {{ version }}）</span>。私人紀錄不進平台。</div>
  </header>
  <div class="toolbar">
    <input v-model="apiKey" type="password" placeholder="家庭 API key" style="min-width:260px" />
    <button @click="load">載入教材</button>
    <button v-for="t in tabs" :key="t.key" :class="{ active: tab === t.key }"
      @click="tab = t.key; selected = null">{{ t.label }}</button>
    <input v-model="query" placeholder="搜尋" />
    <select v-model="stageFilter">
      <option value="">全部階段</option>
      <option v-for="c in stageCodes" :key="c" :value="c">{{ c }}</option>
    </select>
  </div>
  <p v-if="error" class="error">{{ error }}</p>
  <main>
    <section>
      <div v-for="item in visible" :key="item.id || item.code" class="card" @click="selected = item">
        <strong>{{ item.code ? item.code + " " : "" }}{{ item.name }}</strong>
        <div class="meta">
          <span v-if="item.stage_codes">{{ item.stage_codes.join("、") }}　</span>
          <span v-if="item.difficulty">{{ stars(item.difficulty) }}　</span>
          <span v-if="item.scenario">{{ item.scenario }}</span>
          <span v-if="item.direction_name">{{ item.direction_name }}</span>
        </div>
      </div>
      <p v-if="!visible.length" class="meta">尚無資料：輸入 API key 後按「載入教材」，或調整搜尋／篩選。</p>
    </section>
    <section v-if="selected" class="detail">
      <h2>{{ selected.code ? selected.code + " " : "" }}{{ selected.name }}</h2>
      <p v-if="selected.description">{{ selected.description }}</p>
      <p v-if="selected.summary">{{ selected.summary }}</p>
      <p v-if="selected.scenario_reason">情境：{{ selected.scenario }}——{{ selected.scenario_reason }}</p>
      <template v-if="selected.steps && selected.steps[0] && selected.steps[0].activity_name">
        <h3>順序</h3>
        <table><tr><th>#</th><th>活動</th><th>怎麼做</th><th>結束點</th></tr>
          <tr v-for="s in selected.steps" :key="s.order">
            <td>{{ s.order }}</td><td>{{ s.activity_name }}</td><td>{{ s.how }}</td><td>{{ s.endpoint }}</td></tr>
        </table>
        <p>搭配要點：{{ selected.pairing_tip }}</p>
      </template>
      <template v-if="selected.variants">
        <h3>變體（依階段選）</h3>
        <table><tr><th>階段</th><th>難易</th><th>變體</th><th>怎麼做</th><th>結束點</th></tr>
          <tr v-for="(v, i) in selected.variants" :key="i">
            <td>{{ v.stage_code }} {{ v.stage_name }}</td><td>{{ "★".repeat(v.difficulty) }}</td>
            <td>{{ v.label }}</td><td>{{ v.how }}</td><td>{{ v.endpoint }}</td></tr>
        </table>
        <p>共同做法：{{ selected.common_practice }}</p>
      </template>
      <template v-if="selected.observation && typeof selected.observation === 'object'">
        <h3>觀測方式（指標定義）</h3>
        <p>小步：{{ selected.steps.join(" → ") }}</p>
        <p>過關證據：{{ selected.pass_evidence }}</p>
        <p>切入方式：</p>
        <ul><li v-for="(a, i) in selected.approach" :key="i">{{ a }}</li></ul>
        <p>看什麼：{{ selected.observation.watch }}</p>
        <p>怎麼記：{{ selected.observation.record }}</p>
        <p>過關判定：{{ selected.observation.pass_criteria }}</p>
        <p>警訊：{{ selected.observation.warning }}</p>
        <p>卡住換法：{{ selected.stuck_tip }}</p>
      </template>
      <p v-if="typeof selected.observation === 'string'">觀察與調整：{{ selected.observation }}</p>
      <p v-if="selected.pairing">怎麼搭配：{{ selected.pairing }}</p>
    </section>
  </main>
</template>
