<template>
	<div>
		<template v-if="flatList.length === 0">
			<a-empty :description="emptyText" />
		</template>
		<template v-else>
			<!-- 分组模式：组标题 + 组内条目（条目较少，不分页） -->
			<template v-if="props.groups">
				<template
					v-for="group of props.groups"
					:key="group.title"
				>
					<div
						v-if="group.items.length"
						class="group-header"
					>
						{{ group.title }}
					</div>
					<template
						v-for="item of group.items"
						:key="item.key"
					>
						<div class="d-flex gap-2">
							<a-checkbox
								:model-value="isSelected(item)"
								@click.stop="select(item)"
							></a-checkbox>
							<div
								style="flex: 1 1 auto"
								class="item"
								:class="{
									selected: isSelected(item)
								}"
								@click="select(item)"
							>
								<div class="item-content">
									<slot
										name="content"
										:item="item"
									>
										{{ item.key }}
									</slot>
								</div>
							</div>
						</div>
					</template>
				</template>
			</template>
			<!-- 扁平模式：原分页逻辑 -->
			<template v-else>
				<template
					v-for="(item, index) of props.list.slice((state.page - 1) * state.pageSize, state.page * state.pageSize)"
					:key="index"
				>
					<div class="d-flex gap-2">
						<a-checkbox
							:model-value="isSelected(item)"
							@click.stop="select(item)"
						></a-checkbox>
						<div
							style="flex: 1 1 auto"
							class="item"
							:class="{
								selected: isSelected(item)
							}"
							@click="select(item)"
						>
							<div class="item-content">
								<slot
									name="content"
									:item="item"
								>
									{{ item.key }}
								</slot>
							</div>
						</div>
					</div>
				</template>
			</template>

			<div class="selector-footer">
				<div
					v-if="!props.groups"
					class="d-flex justify-content-center"
				>
					<a-pagination
						:total="flatList.length"
						:show-size-changer="false"
						:show-quick-jumper="true"
						:show-total="true"
						:hide-on-single-page="true"
						:default-current="1"
						:default-page-size="state.pageSize"
						@change="(page) => (state.page = page)"
					>
					</a-pagination>
				</div>

				<div class="mt-3">
					<a-space class="d-flex justify-content-between">
						<span v-if="props.multiple"> 共选中 {{ selected.length }} 个 </span>
						<a-space>
							<a-tooltip :content="removeAllText">
								<a-button
									v-if="selected.length"
									size="mini"
									type="outline"
									status="danger"
									@click="removeAll"
								>
									<template #icon>
										<Trash2Icon />
									</template>
								</a-button>
							</a-tooltip>
							<!-- 底部操作插槽：与确认按钮同一行，用于放置额外按钮（如“跳过该步骤”） -->
							<slot name="actions" />
							<a-button
								style="width: 100px"
								type="primary"
								@click="confirm"
							>
								{{ confirmText }}
							</a-button>
						</a-space>
					</a-space>
				</div>
			</div>
		</template>
	</div>
</template>

<script setup lang="ts" generic="Item extends {key: string}  ">
import { Ref, ref, reactive, computed } from 'vue';
import { Trash2Icon } from 'lucide-vue-next';

const props = withDefaults(
	defineProps<{
		list?: Item[];
		/** 可选分组展示（内置/第三方等分类）：空组自动隐藏；不传时行为与原扁平列表一致 */
		groups?: { title: string; items: Item[] }[];
		selected?: Item[];
		onSelect?: (items: Item[]) => void;
		multiple?: boolean;
		confirmText?: string;
		emptyText?: string;
		removeAllText?: string;
	}>(),
	{
		list: () => [],
		groups: undefined,
		selected: () => [],
		onSelect: () => {},
		multiple: false,
		confirmText: '确定',
		emptyText: '暂无数据',
		removeAllText: '移除全部已选'
	}
);

/** 扁平条目（空态判断与分页计数用；分组模式=各组条目拼接） */
const flatList = computed(() => (props.groups ? props.groups.flatMap((g) => g.items) : props.list));

const selected = ref<Item[]>([...props.selected]) as Ref<Item[]>;

const state = reactive({
	page: 1,
	pageSize: 8
});

function confirm() {
	console.log(selected.value);
	props.onSelect(selected.value);
}

function select(item: Item) {
	let next: Item[];
	if (props.multiple) {
		const index = selected.value.findIndex((i) => i.key === item.key);
		if (index === -1) {
			next = [...selected.value, item];
		} else {
			next = selected.value.filter((i) => i.key !== item.key);
		}
	} else {
		next = isSelected(item) ? [] : [item];
	}
	selected.value = next;
}

function removeAll() {
	selected.value = [];
}

/** 按 key 剔除选中项（如条目被卸载后清理选中态，保持弹窗打开且不残留已删条目） */
function removeSelected(key: string) {
	selected.value = selected.value.filter((i) => i.key !== key);
}
defineExpose({ removeSelected });

function isSelected(item: Item) {
	return selected.value.find((i) => i.key === item.key) !== undefined;
}

</script>

<style scoped lang="less">
.selector-footer {
	position: sticky;
	bottom: 0;
	z-index: 1;
	background: var(--color-bg-1);
	margin-top: 8px;
	padding-top: 8px;
	border-top: 1px solid var(--color-fill-2);
}

.group-header {
	font-size: 12px;
	font-weight: 600;
	color: var(--theme-text-color-secondary);
	margin: 10px 0 4px 2px;
}

.item {
	border: 1px solid #e1e1e18c;
	padding: 6px;
	margin: 4px 0px;
	border-radius: 4px;
	cursor: pointer;

	&.selected {
		border: 1px solid #0d6efd8c;
	}
}

.selector-box {
	display: inline-block;
	width: 14px;
	height: 14px;
	border: 1px solid #c9cdd4;
	border-radius: 2px;
	background-color: #fff;

	&.radio {
		border-radius: 50%;
	}
}
</style>
