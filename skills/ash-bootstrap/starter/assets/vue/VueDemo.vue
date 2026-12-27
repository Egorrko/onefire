<script setup lang="ts">
import { computed, ref } from "vue"
import { ListTodo, Plus, Trash2 } from "@lucide/vue"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Item, ItemActions, ItemContent, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { t } from "@/lib/i18n"
import { type Refusal, useScreen } from "@/lib/screens/screen"
import { vueDemoLive } from "@/lib/screens/vue-demo-live"

type FilterType = "all" | "active" | "completed"

const props = defineProps<{
  todos: Array<{ id: string; text: string; completed: boolean }>
}>()

const text = ref("")
// data: the props with what the person has just done and the server has not answered yet
const { data, act, error, pending } = useScreen(vueDemoLive, props, {
  add_todo() {
    text.value = ""
  },
})
// the rules of the action, checked here before the server checks them again
const problem = computed(() => act.add_todo.problems({ text: text.value }).text)

// a refusal that names an input is shown at that input, so it does not go to `error` (quiet)
const refused = ref<Refusal | null>(null)
async function add() {
  const reply = await act.add_todo({ text: text.value }, { quiet: true })
  refused.value = reply.ok ? null : reply
}
const textError = computed(() => (text.value && problem.value ? t("demo.too_long", { max: 50 }) : refused.value?.error))

// what only this page knows stays on the page
const filter = ref<FilterType>("all")

const filterByType = (type: FilterType) => {
  switch (type) {
    case "active":
      return data.todos.filter(todo => !todo.completed)
    case "completed":
      return data.todos.filter(todo => todo.completed)
    default:
      return data.todos
  }
}
const filteredTodos = computed(() => filterByType(filter.value))
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-8">
    <div class="space-y-2">
      <h1 class="text-3xl font-bold">{{ t("demo.title") }}</h1>
      <p class="text-muted-foreground">{{ t("demo.about") }}</p>
    </div>

    <form @submit.prevent="add">
      <Field :data-invalid="!!textError">
        <FieldLabel for="todo-text">{{ t("demo.new") }}</FieldLabel>
        <div class="flex gap-2">
          <Input id="todo-text" v-model="text" :placeholder="t('demo.placeholder')" :aria-invalid="!!textError" aria-describedby="todo-text-error" />
          <Button type="submit" :disabled="!!problem || pending.add_todo"><Plus />{{ t("demo.add") }}</Button>
        </div>
        <FieldError v-if="textError" id="todo-text-error">{{ textError }}</FieldError>
      </Field>
    </form>

    <!-- what is refused outside the form: a todo completed or deleted -->
    <p v-if="error" role="alert" class="text-sm text-destructive">{{ error }}</p>

    <section class="space-y-4">
      <div class="flex flex-wrap gap-1" role="group" :aria-label="t('demo.filter')">
        <Button
          v-for="filterType in ['all', 'active', 'completed'] as FilterType[]"
          :key="filterType"
          size="sm"
          :variant="filter === filterType ? 'secondary' : 'ghost'"
          :aria-pressed="filter === filterType"
          @click="filter = filterType"
        >
          {{ t(`demo.${filterType}`) }}
          ({{ filterByType(filterType).length }})
        </Button>
      </div>

      <p class="text-sm text-muted-foreground">{{ t("demo.left", { count: filterByType("active").length }) }}</p>

      <ItemGroup v-if="filteredTodos.length > 0" class="gap-2">
        <Item v-for="todo in filteredTodos" :key="todo.id" role="listitem" variant="outline" size="sm">
          <ItemMedia>
            <Checkbox
              :model-value="todo.completed"
              :aria-label="todo.text"
              @update:model-value="act.complete_todo({ id: todo.id, completed: !todo.completed })"
            />
          </ItemMedia>
          <ItemContent>
            <ItemTitle><span :class="todo.completed && 'text-muted-foreground line-through'">{{ todo.text }}</span></ItemTitle>
          </ItemContent>
          <ItemActions>
            <Button variant="ghost" size="icon" :aria-label="t('demo.delete', { text: todo.text })" @click="act.delete_todo({ id: todo.id })"><Trash2 /></Button>
          </ItemActions>
        </Item>
      </ItemGroup>

      <Empty v-else>
        <EmptyHeader>
          <EmptyMedia variant="icon"><ListTodo /></EmptyMedia>
          <EmptyTitle>{{ t(`demo.none.${filter}`) }}</EmptyTitle>
          <EmptyDescription>{{ t("demo.empty") }}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </section>
  </div>
</template>
