<script setup name="CustomerTable">
import showDialog from '@/imperatives/showDialog';
import { deleteCustomerData, fetchCustomerData, updateCustomerData, fetchCountriesData } from '@i';
import { ElLoading, ElMessage, ElMessageBox } from 'element-plus';
import { h, onMounted, reactive, readonly, ref, toRaw } from 'vue';
import editCustomer from './editCustomer.vue';
import TheaderInputFilter from '@/tables/TheaderInputFilter.vue';
import TheaderSelectFilter from '@/tables/TheaderSelectFilter.vue';
import { Search, Refresh } from '@element-plus/icons-vue'
import { usePagination, loadingRef } from '@/hooks/common';

defineOptions({
  name: 'CustomerTable',
});

const rowIndexValue = 5;

const pageSizes = [10, 20, 50, 100];

const queryInit = {
  address: '',
  name: '',
  countryList: [],
};

const rowData = reactive({});

const query = reactive(structuredClone(queryInit));

const { paginationState, resetPagination, total, handlePageIndexChange, handlePageSizeChange } = usePagination({ handleSearch: getData });

const tableData = ref([]);

const getParams = () => {
  const params = {
    ...query,
    ...paginationState
  };
  return params;
}

// 获取表格数据
function getData() {
  const params = getParams();
  loadingRef.value = true;
  fetchCustomerData(params).then((res) => {
    const list = res?.list || [];
    list.splice(rowIndexValue, 0, {
      customerId: '',
      firstName: '',
      lastName: '',
      company: '',
      address: '',
      city: '',
      state: '',
      country: '',
      email: '',
    });
    tableData.value = list;
    total.value = res?.pageTotal ?? 0;
  }).finally(() => {
    loadingRef.value = false;
  })
}

// 重置操作
function handleReset() {
  resetPagination();
  Object.assign(query, {
    ...structuredClone(queryInit)
  });
  handleSearch();
}

// 查询操作
function handleSearch() {
  paginationState.pageIndex = 1;
  getData();
}

// 删除操作
function handleDelete(row) {
  // 二次确认删除
  ElMessageBox.confirm('确定要删除吗？', '提示', {
    type: 'warning',
  })
    .then(async (status) => {
      if (status === 'confirm') {
        const loadingInstance = ElLoading.service();
        const resp = await deleteCustomerData({
          customerId: row.customerId,
        });
        loadingInstance.close();
        if (resp && resp.code === '0') {
          ElMessage.success(resp.msg || '删除成功');
          handleSearch();
        }
        else {
          ElMessage.error(resp.msg || '删除失败');
        }
      }
    })
    .catch((err) => {
      console.error(err.message);
    });
}

// 表格编辑时弹窗和保存
const form = reactive({
  name: '',
  address: '',
});
let editCustomerInstance;
// 点击[编辑]事件
function handleEdit(row) {
  const submit = (data) => {
    saveEdit(data);
  };
  const cancel = () => {
    editCustomerInstance?.destroy?.();
  };
  editCustomerInstance = showDialog({
    title: '编辑',
    width: '30%',
    slots: {
      default: () => h(editCustomer, { formInit: toRaw(row), cancel, submit }),
    },
  });
}
// 编辑提交事件
async function saveEdit(data) {
  const parmas = { ...data };
  const [firstName, lastName] = parmas.fullName.split(' ');
  Object.assign(parmas, {
    firstName,
    lastName,
  });
  const loadingInstance = ElLoading.service();
  const resp = await updateCustomerData(readonly(parmas));
  loadingInstance.close();
  if (resp && resp.code === '0') {
    editCustomerInstance?.destroy?.();
    ElMessage.success((resp && resp.msg) || '操作成功');
    handleSearch();
  }
  else {
    ElMessage.error((resp && resp.msg) || '操作失败');
  }
}

const map = new Map();

const buttonRef = ref();
const popoverRef = ref();

function mouseenterEvt(data) {
  Object.assign(rowData, { ...data });
  const el = map.get(data);
  buttonRef.value = el;
}

function closePopover(instance) {
  instance.hide();
}

const fetchCountryOptions = async (searchKey) => {
  const resp = await fetchCountriesData({ country: searchKey });
  if (Array.isArray(resp?.list) && resp.list.length > 0) {
    return resp.list.map((item) => ({
      value: item,
      label: item,
    }));
  }
  return [];
};

const spanMethod = ({ row, column, rowIndex, columnIndex, table }) => {
  if (rowIndex === rowIndexValue) {
    if (columnIndex === 0) {
      return {
        rowspan: 1,
        colspan: 10
      }

    }
    return {
      rowspan: 0,
      colspan: 0
    }
  }
  return {
    rowspan: 1,
    colspan: 1
  }
};

const rowClassName = ({ row, rowIndex }) => {
  if (rowIndex === rowIndexValue) {
    return 'row-span-class';
  }
  return '';
};

onMounted(getData);
</script>

<template>
  <div>
    <div class="crumbs">
      <el-breadcrumb separator="/">
        <el-breadcrumb-item>
          <i class="el-icon-lx-cascades" />
          客户表格
        </el-breadcrumb-item>
      </el-breadcrumb>
    </div>
    <div class="container">
      <div class="handle-box">
        <el-form :inline="true">
          <el-form-item label="地址">
            <el-input v-model="query.address" placeholder="请输入地址" class="w248 handle-input" />
          </el-form-item>
          <el-form-item>
            <el-button-group>
              <el-button type="primary" :icon="Refresh" @click="handleReset">
                重置
              </el-button>
              <el-button type="primary" :icon="Search" @click="handleSearch">
                搜索
              </el-button>
            </el-button-group>
          </el-form-item>
        </el-form>
      </div>
      <div class="el-table-container">
        <el-table v-loading="loadingRef" :row-class-name="rowClassName" ref="customerTable" table-layout="auto"
          :data="tableData" border class="table" :span-method="spanMethod" header-cell-class-name="table-header">
          <el-table-column prop="customerId" label="客户编号" label-class-name="label-nowrap" align="center" />
          <el-table-column prop="fullName" label="客户代表">
            <template #header="data">
              <TheaderInputFilter v-model="query.name" @confirm="handleSearch" @reset="handleSearch" :data="data" />
            </template>
            <template #default="{ row }">
              <span>
                {{ row.firstName }} {{ row.lastName }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="company" label-class-name="label-nowrap" label="客户公司" />
          <el-table-column prop="address" label="客户地址" />
          <el-table-column prop="city" label="城市" />
          <el-table-column prop="state" label-class-name="label-nowrap" label="省|州" />
          <el-table-column prop="country" label="国家">
            <template #header="data">
              <TheaderSelectFilter :fetchOptions="fetchCountryOptions" v-model="query.countryList" :data="data"
                @confirm="handleSearch" @reset="handleSearch" />
            </template>
          </el-table-column>
          <el-table-column prop="email" label="邮件" />
          <el-table-column label="操作" align="center">
            <template #default="scope">
              <div class="d-flex">
                <el-button :text="true" @click="handleEdit(scope.row)">
                  编辑
                </el-button>
                <span>
                  <el-button :text="true" class="red" @click="handleDelete(scope.row)">
                    删除
                  </el-button>
                </span>

              </div>
            </template>
          </el-table-column>
          <template #empty>
            <div class="custom-empty">
              <i class="el-icon-warning"></i>
              <span>暂无数据，请稍后再试！</span>
            </div>
          </template>
        </el-table>
      </div>
      <div class="pagination">
        <el-pagination background layout="total, sizes, prev, pager, next" :current-page="paginationState.pageIndex"
          v-model:page-size="paginationState.pageSize" :page-sizes="pageSizes" :total="total"
          @current-change="handlePageIndexChange" @size-change="handlePageSizeChange" />
      </div>
    </div>
    <el-popover ref="popoverRef" :virtual-ref="buttonRef" placement="right" trigger="hover" virtual-triggering>
      <div>
        <el-button @click="closePopover(popoverRef)">
          关闭
        </el-button>
        <span> {{ rowData.company }} </span>
      </div>
    </el-popover>
  </div>
</template>

<style scoped>
.handle-box {
  margin-bottom: 20px;
}

.handle-select {
  width: 120px;
}

.table {
  width: 100%;
  font-size: 14px;
}

.red {
  color: #ff0000;
}

.mr10 {
  margin-right: 10px;
}

.table-td-thumb {
  display: block;
  margin: auto;
  width: 40px;
  height: 40px;
}

:deep(.el-table__body-wrapper) {
  tr {
    &:has(+ .row-span-class) {
      background-color: #fff3cd;
      /* 浅黄 */
    }

    &.row-span-class+tr {
      background-color: pink;
      /* 浅黄 */
    }
  }
}
</style>
