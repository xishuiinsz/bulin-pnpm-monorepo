import { inValidNumber } from "@/utils/const";
import { customRef, onUnmounted, reactive, ref } from "vue";

export const pageSizes = [10, 20, 50, 100];
export const defaultPagination = {
  pageIndex: 1,
  pageSize: 10,
};

export const usePagination = (
  data = {
    ...defaultPagination,
    handleSearch: () => { },
  },
) => {
  const paginationState = reactive({
    pageIndex: data.pageIndex,
    pageSize: data.pageSize,
  });

  const total = ref(0);

  const resetPagination = () => {
    paginationState.pageIndex = defaultPagination.pageIndex;
    paginationState.pageSize = defaultPagination.pageSize;
  };

  const handlePageIndexChange = (newPageIndex: number) => {
    paginationState.pageIndex = newPageIndex;
    data.handleSearch?.();
  };

  const handlePageSizeChange = (newPageSize: number) => {
    paginationState.pageSize = newPageSize;
    paginationState.pageIndex = defaultPagination.pageIndex;
    data.handleSearch?.();
  };

  return {
    paginationState,
    resetPagination,
    total,
    handlePageIndexChange,
    handlePageSizeChange,
  };
};

export const useExpandCollapseColumns = () => {
  const expandedColumns = reactive<Record<string, any>>({});
  const columnClick = (data: { name: string; children: any[] }) => {
    if (Object.keys(expandedColumns).includes(data.name)) {
      const restChildren = Reflect.get(expandedColumns, data.name);
      data.children.push(...restChildren);
      Reflect.deleteProperty(expandedColumns, data.name);
    } else {
      const restChildren = data.children.splice(1);
      expandedColumns[data.name] = restChildren;
    }
  };
  return {
    expandedColumns,
    columnClick,
  };
};

export const useLinkUpSearch = () => {
  const searchMap = new Map<Function, string>();

  const linkUpSearch = (handler: Function, name: string) => {
    const handlerList = [...searchMap.keys()];
    if (handlerList.includes(handler)) {
      const preName = searchMap.get(handler);
      if (String(preName) !== String(name)) {
        handlerList.forEach((item) => {
          searchMap.set(item, name);
          if (item !== handler) {
            item?.(name);
          }
        });
      }
    } else {
      searchMap.set(handler, name);
    }
  };

  onUnmounted(() => {
    searchMap.clear();
  });

  return linkUpSearch;
};

export const loadingRef = customRef((track, trigger) => {
  let loadingCount = 0;
  return {
    get() {
      track()
      return loadingCount > 0
    },
    set(value) {
      trigger()
      if (value) {
        loadingCount = loadingCount + 1
      } else {
        loadingCount = loadingCount - 1
      }
      loadingCount = Math.max(0, loadingCount)
    }
  }
})

export const useTableSort = <T extends Record<string, unknown>>(list: T[]) => {
  let tableList = Array.isArray(list) ? list : [];
  const setTableData = (data: T[]) => {
    if (Array.isArray(data)) {
      tableList = data;
    }
  }
  const sortTableData = (config: { sortBy: string; sort: 'asc' | 'desc' | null }) => {
    const { sortBy, sort } = config || {};
    if (!sortBy || !sort || !['asc', 'desc'].includes(sort)) {
      return tableList;
    }
    const sortFunction = (data: T) => {
      const value = Reflect.get(data, sortBy);
      if (inValidNumber.includes(value)) {
        return false;
      }
      return isFinite(value as number);
    }
    const numbericList = tableList.filter(sortFunction);
    const nonNumbericList = tableList.filter((data) => !sortFunction(data));
    const sortedList = numbericList.sort((a: T, b: T) => {
      const aValue = Reflect.get(a, sortBy) as number;
      const bValue = Reflect.get(b, sortBy) as number;
      if (sort === 'asc') {
        return aValue - bValue;
      }
      return bValue - aValue;
    });
    return [...sortedList, ...nonNumbericList];
  }
  return { setTableData, sortTableData }
}