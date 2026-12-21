<script setup lang="ts">
import { ref } from "vue";

import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { useToastStore } from "@/stores/toast";

// Admin group creation (US-063 T03): name plus action checkboxes,
// stored in DB through the groups API.
const toast = useToastStore();
const name = ref("");
const actions = ref<string[]>([]);
const knownActions = ["manage_accounts", "change_roles", "parent"];

async function createGroup() {
  try {
    await apiClient.post(endpoints.adminGroups, {
      name: name.value.trim(),
      actions: actions.value,
    });
    toast.push({
      message: "群組已建立。",
      severity: "info",
      code: "admin.group-created",
    });
    name.value = "";
    actions.value = [];
  } catch {
    toast.push({
      message: "群組建立失敗，名稱可能重複。",
      severity: "error",
      code: "admin.group-failed",
    });
  }
}
</script>

<template>
  <main class="admin-groups">
    <h1>角色群組</h1>
    <label>
      群組名稱
      <input v-model="name" type="text" />
    </label>
    <fieldset>
      <legend>權限</legend>
      <label v-for="action in knownActions" :key="action">
        <input v-model="actions" type="checkbox" :value="action" />
        {{ action }}
      </label>
    </fieldset>
    <button type="button" :disabled="!name.trim()" @click="createGroup">
      建立群組
    </button>
  </main>
</template>

<style scoped>
.admin-groups {
  display: grid;
  gap: 1rem;
  max-width: 32rem;
  margin: 0 auto;
  padding: 1.5rem;
}
fieldset {
  display: grid;
  gap: 0.5rem;
}
</style>
