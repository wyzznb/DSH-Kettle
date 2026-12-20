window.__ModuleLoader__.load({
  id: '@local/dsh-kettle',
  factory(require) {
    'use strict';
    const React = require('react');
    const { useState, useEffect, useMemo, useRef, useCallback } = React;
    const h = React.createElement;
    const TAB_ID = '@local/dsh-kettle';
    const KIND = 'kettle';
    const NODE_W = 132;
    const NODE_H = 80;
    const ICON = 40;
    const ICON_TOP = 4;
    const ICON_CX = NODE_W / 2;
    const ICON_CY = ICON_TOP + ICON / 2;
    const HOP_COLOR = '#4a6fa5';
    const BRIDGE_BASE = 'kettle-bridge';
    const UNDO_LIMIT = 15;

    function bridgeDirectoryBase() {
      const raw = typeof document !== 'undefined' && document.baseURI ? document.baseURI : '';
      try {
        const url = new URL(raw || 'http://dsh.internal/', 'http://dsh.internal/');
        url.search = '';
        url.hash = '';
        if (!url.pathname.endsWith('/')) url.pathname += '/';
        return url.href;
      } catch (e) {
        return 'http://dsh.internal/';
      }
    }

    function bridgeUrl(path) {
      try {
        return new URL((BRIDGE_BASE + path).replace(/^\/+/, ''), bridgeDirectoryBase()).toString();
      } catch (e) {
        return BRIDGE_BASE + path;
      }
    }

    function postBridgeState(payload) {
      try {
        return fetch(bridgeUrl('/state'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
          .then((r) => r.json())
          .catch(() => null);
      } catch (e) {
        return Promise.resolve(null);
      }
    }

    const STORAGE_KEY = 'dsh-kettle.open-document.v1';

    function readLocalSaved() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (!data || typeof data.fileName !== 'string' || !data.fileName) return null;
        if (typeof data.xml !== 'string' || !data.xml) return null;
        return data;
      } catch (e) {
        return null;
      }
    }

    function writeLocalSaved(payload) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch (e) {
        /* storage may be unavailable */
      }
    }

    const ICON_GLYPHS = {
      TableInput: '▦',
      TableOutput: '▦',
      SelectValues: 'A/B',
      FilterRows: '▽',
      StreamLookup: '⌕',
      ValueMapper: 'A→B',
      SortRows: '⇅',
      JoinRows: '⋈',
      Calculator: '∑',
      Constant: 'C',
      Dummy: '·',
      InsertUpdate: '⇩',
      Update: '↻',
      Delete: '✕',
      SwitchCase: '⑂',
      RowGenerator: '＋',
      GetVariable: 'V',
      SetVariable: 'V',
      Start: '▶',
      Success: '✓',
      SQLFileInput: 'SQL',
      SQLFileOutput: 'SQL',
      ExecSQL: 'SQL',
      TableExists: '?',
      JavaScript: 'JS',
      Script: 'JS',
      GetXML: 'XML',
      XMLInput: 'XML',
      JSONInput: '{}',
      JSONOutput: '{}',
      TextFileInput: 'TXT',
      CSVInput: 'CSV',
      ExcelInput: 'XLS',
      ExcelWriterTransform: 'XLS',
      GetFileNames: '≡',
      GetSystemInfo: 'i',
      SystemInfo: 'i',
      GetXMLData: 'XML',
      GetRowsFromResult: '▤',
      CopyRowsToResult: '▤',
      WriteToLog: 'LOG',
      Abort: 'STOP',
      Dummy2: '·',
      TableExists: '?',
      DatabaseLookup: '⌕',
      GetTableNames: '▦',
      PropertyInput: 'P',
      SynchronizeAfterMerge: '⇄',
    };

    function iconGlyph(type) {
      if (ICON_GLYPHS[type]) return ICON_GLYPHS[type];
      if (/SQL/i.test(type)) return 'SQL';
      if (/Script|JavaScript/i.test(type)) return 'JS';
      if (/XML/i.test(type)) return 'XML';
      if (/JSON/i.test(type)) return '{}';
      if (/CSV/i.test(type)) return 'CSV';
      if (/Excel/i.test(type)) return 'XLS';
      if (/Table|Database|Row/i.test(type)) return '▦';
      if (/File/i.test(type)) return 'FILE';
      if (/HTTP|Rest|Kafka/i.test(type)) return 'API';
      return (type || '?').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?';
    }

    // ------------------------------------------------------------------ labels

    const TYPE_LABELS = {
      TableInput: '表输入',
      TableOutput: '表输出',
      SelectValues: '字段选择',
      FilterRows: '过滤记录',
      StreamLookup: '流查询',
      ValueMapper: '值映射',
      SortRows: '排序记录',
      JoinRows: '记录集连接',
      MergeJoin: '合并连接',
      Calculator: '计算器',
      Constant: '增加常量',
      Dummy: '空操作',
      InsertUpdate: '插入/更新',
      Update: '更新',
      Delete: '删除',
      SwitchCase: '条件分发',
      RowGenerator: '生成记录',
      GetXMLData: '获取XML数据',
      XMLInput: '获取XML数据',
      XMLOutput: 'XML输出',
      JSONInput: 'JSON输入',
      JSONOutput: 'JSON输出',
      CSVInput: 'CSV文件输入',
      CSVOutput: 'CSV文件输出',
      ExcelInput: 'Excel输入',
      ExcelWriterTransform: 'Excel输出',
      FixedInput: '固定宽度输入',
      GetVariable: '获取变量',
      SetVariable: '设置变量',
      Unique: '去除重复记录',
      GroupBy: '分组',
      ConcatFields: '连接字段',
      StringOperations: '字符串操作',
      ReplaceString: '字符串替换',
      NumberRange: '数据范围',
      IfNull: '空值处理',
      SplitFieldToRows: '拆分字段',
      MergeRows: '合并记录',
      GetSystemInfo: '获取系统信息',
      SystemInfo: '获取系统信息',
      GetFileNames: '获取文件名',
      GetRowsFromResult: '从结果获取记录',
      CopyRowsToResult: '复制记录到结果',
      WriteToLog: '写日志',
      Abort: '中止',
      JavaScript: 'JavaScript代码',
      Script: '脚本',
      ExecSQL: '执行SQL脚本',
      SQLFileInput: 'SQL文件输入',
      SQLFileOutput: 'SQL文件输出',
      TableExists: '检查表是否存在',
      DatabaseLookup: '数据库查询',
      GetTableNames: '获取表名',
      PropertyInput: '属性输入',
      SynchronizeAfterMerge: '同步后合并',
      TextFileInput: '文本文件输入',
      SPECIAL: '特殊（开始/成功）',
      TRANS: '转换',
      JOB: '作业',
      SQL: 'SQL',
      MAIL: '邮件',
      START: '启动',
      SUCCESS: '成功',
    };

    const LABELS = {
      name: '名称',
      description: '描述',
      connection: '数据库连接',
      sql: 'SQL 查询',
      schema: '模式 (schema)',
      table: '目标表',
      limit: '限制行数',
      commit: '提交数量',
      fields: '字段',
      remove: '删除字段',
      meta: '元数据',
      compare: '过滤条件',
      lookup: '查询',
      keys: '键',
      key: '键',
      aggregation: '聚合',
      from: '来源步骤',
      send_true_to: '真分支目标',
      send_false_to: '假分支目标',
      use_variable_substitution: '变量替换',
      distinct: '去重',
      datefrom: '起始日期',
      dateto: '截止日期',
      filename: '文件名',
      jobname: '作业名',
      directory: '目录',
      pass_all_parameters: '传递全部参数',
      parameters: '参数',
      evaluate: '求值',
      unconditional: '无条件',
      repository_dir: '仓库目录',
      input_file: '输入文件',
      output_file: '输出文件',
      separator: '分隔符',
      file_format: '文件格式',
      encoding: '编码',
      header: '包含表头',
      start: '开始',
      repeat: '重复',
      intervalSeconds: '间隔秒',
      intervalMinutes: '间隔分',
      hour: '小时',
      minutes: '分钟',
      weekDay: '星期',
      DayOfMonth: '每月日期',
      rename: '改名',
      type: '类型',
      format: '格式',
      length: '长度',
      precision: '精度',
      currency: '货币符号',
      decimal: '小数符号',
      group: '分组符号',
      group_symbol: '分组符号',
      value: '值',
      set_type: '设置类型',
      trim_type: '去空格',
      pad_type: '补齐方式',
      pad_char: '补齐字符',
      pad_length: '补齐长度',
      nullif: '空值处理',
      set_empty_string: '设为空字符串',
      aggregate: '聚合方式',
      subject: '作用字段',
      ascending: '升序',
      case_sensitive: '区分大小写',
      casesensitive: '区分大小写',
      target: '目标',
      negated: '取反',
      leftvalue: '左值（字段）',
      function: '条件',
      rightvalue: '右值',
      name2: '新字段名',
      evaluation: '条件评估',
      unconditional: '无条件',
      success: '成功',
      start: '启动',
      json_output_file: '输出 JSON 文件',
      json_input_file: '输入 JSON 文件',
      file: '文件',
      field: '字段',
      fieldname: '字段名',
      json_bloc_name: 'JSON 块名',
      operation: '操作',
      compare: '比较',
      lookup: '流查询字段',
      remove: '删除字段',
      meta: '元数据',
      fields: '字段',
      keys: '键',
      values: '值映射',
      parameter: '参数',
      parameters: '参数',
      attributes: '属性',
      method: '方法',
      schema_name: '模式名',
      draw: '绘制',
      distribute: '分发',
      copies: '副本数',
      commit: '提交数量',
      truncate_table: '清空表',
      use_batch: '批量写入',
      spec_connection: '指定连接',
      partition: '分区',
    };

    function labelOf(tag) {
      return LABELS[tag] || tag;
    }

    function typeLabel(type) {
      return TYPE_LABELS[type] || type || '未知类型';
    }

    const INPUT_TYPES = ['TableInput', 'CSVInput', 'JSONInput', 'GetXMLData', 'XMLInput', 'ExcelInput', 'FixedInput', 'RowGenerator', 'GetVariable', 'PropertyInput', 'TextFileInput', 'GetSystemInfo', 'SystemInfo', 'GetFileNames'];
    const FLOW_TYPES = ['Dummy', 'FilterRows', 'SwitchCase', 'Start', 'Success', 'SPECIAL'];
    const OUTPUT_TYPES = ['TableOutput', 'CSVOutput', 'JSONOutput', 'JSONOutput', 'XMLOutput', 'ExcelWriterTransform', 'InsertUpdate', 'Update', 'Delete', 'SynchronizeAfterMerge'];

    function categoryOf(type) {
      if (INPUT_TYPES.indexOf(type) >= 0) return 'input';
      if (OUTPUT_TYPES.indexOf(type) >= 0) return 'output';
      if (FLOW_TYPES.indexOf(type) >= 0) return 'flow';
      return 'transform';
    }

    function categoryColor(type) {
      const cat = categoryOf(type);
      if (cat === 'input') return 'var(--dsw-alias-state-business-primary, #2563eb)';
      if (cat === 'output') return 'var(--dsw-alias-state-success-primary, #16a34a)';
      if (cat === 'flow') return 'var(--dsw-alias-brand-primary, #7c3aed)';
      return 'var(--dsw-alias-state-warn-primary, #d97706)';
    }

    // ------------------------------------------------------------ XML helpers

    function childEl(parent, name) {
      if (!parent || !parent.children) return null;
      for (let i = 0; i < parent.children.length; i++) {
        const e = parent.children[i];
        if (e && e.localName === name) return e;
      }
      return null;
    }

    function getText(parent, name, fallback) {
      const e = childEl(parent, name);
      if (!e) return fallback === undefined ? '' : fallback;
      return e.textContent === undefined || e.textContent === null ? '' : String(e.textContent);
    }

    function setText(parent, name, value) {
      let e = childEl(parent, name);
      if (!e) {
        const doc = parent.ownerDocument;
        e = doc.createElement(name);
        parent.appendChild(e);
      }
      e.textContent = String(value);
    }

    function serializeXml(el) {
      return new XMLSerializer().serializeToString(el);
    }

    function serializeDoc(doc) {
      let xml = new XMLSerializer().serializeToString(doc);
      if (/^\s*<\?xml/.test(xml)) xml = xml.replace(/^(\s*<\?xml[^>]*\?>)\s*/, '$1\n');
      else xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + xml;
      return xml;
    }

    function replaceChildXml(doc, parent, oldEl, xmlText) {
      const wrapped = new DOMParser().parseFromString('<root>' + xmlText + '</root>', 'application/xml');
      const err = wrapped.getElementsByTagName('parsererror')[0];
      if (err) throw new Error('XML 格式错误：' + String(err.textContent || '').replace(/\s+/g, ' ').slice(0, 120));
      const newEl = wrapped.documentElement && wrapped.documentElement.firstElementChild;
      if (!newEl) throw new Error('没有可替换的元素');
      if (newEl.localName !== oldEl.localName) throw new Error('元素名必须保持为 <' + oldEl.localName + '>');
      const imported = doc.importNode(newEl, true);
      oldEl.replaceWith(imported);
      return imported;
    }

    function getPos(el) {
      const gui = childEl(el, 'GUI');
      const host = gui || el;
      return {
        x: parseInt(getText(host, 'xloc', '0'), 10) || 0,
        y: parseInt(getText(host, 'yloc', '0'), 10) || 0,
      };
    }

    function setPos(doc, item, x, y) {
      const isJobEntry = item.el.localName === 'entry';
      let host;
      if (isJobEntry) host = item.el;
      else {
        host = childEl(item.el, 'GUI');
        if (!host) {
          host = doc.createElement('GUI');
          item.el.appendChild(host);
        }
      }
      setText(host, 'xloc', String(Math.round(x)));
      setText(host, 'yloc', String(Math.round(y)));
    }

    // ------------------------------------------------------ model editing helpers

    const PALETTE = {
      ktr: [
        { title: '输入', types: ['TableInput', 'CSVInput', 'ExcelInput', 'JSONInput', 'GetXMLData', 'TextFileInput', 'FixedInput', 'GetFileNames', 'RowGenerator', 'GetVariable', 'SystemInfo', 'PropertyInput'] },
        { title: '输出', types: ['TableOutput', 'InsertUpdate', 'Update', 'Delete', 'SynchronizeAfterMerge', 'CSVOutput', 'ExcelWriterTransform', 'JSONOutput', 'XMLOutput'] },
        { title: '转换', types: ['SelectValues', 'SortRows', 'ValueMapper', 'Calculator', 'Constant', 'NumberRange', 'IfNull', 'SplitFieldToRows', 'StringOperations', 'ReplaceString', 'ConcatFields', 'Unique', 'StreamLookup', 'JoinRows', 'MergeJoin'] },
        { title: '流程', types: ['FilterRows', 'SwitchCase', 'Dummy', 'WriteToLog', 'Abort', 'SetVariable', 'GetRowsFromResult', 'CopyRowsToResult'] },
        { title: '脚本', types: ['JavaScript', 'ExecSQL'] },
        { title: '查询', types: ['TableExists', 'GetTableNames'] },
        { title: '连接', types: ['SQLFileInput', 'SQLFileOutput'] },
        { title: '统计', types: ['GroupBy'] },
      ],
      kjb: [
        { title: '作业条目', types: ['START', 'TRANS', 'JOB', 'SUCCESS', 'MAIL'] },
      ],
    };

    const STEP_DEFAULTS = {
      TableInput: [['connection', ''], ['sql', ''], ['limit', '0'], ['lookup', ''], ['execute_each_row', 'N'], ['variables_active', 'N'], ['lazy_conversion_active', 'N'], ['cached_row_meta_active', 'N']],
      TableOutput: [['connection', ''], ['schema', ''], ['table', ''], ['commit', '1000'], ['truncate', 'N'], ['ignore_errors', 'N'], ['use_batch', 'N'], ['specify_fields', 'N'], ['partitioning_enabled', 'N'], ['partitioning_field', ''], ['partitioning_daily', 'N'], ['partitioning_monthly', 'Y'], ['tablename_in_field', 'N'], ['tablename_field', ''], ['tablename_in_table', 'Y'], ['return_keys', 'N'], ['return_field', '']],
      SelectValues: [['fields', [['select_unspecified', 'N']]]],
      FilterRows: [['send_true_to', ''], ['send_false_to', ''], ['compare', [['condition', [['negated', 'N'], ['leftvalue', ''], ['function', 'equal'], ['rightvalue', '']]]]]],
      Constant: [['fields', [['field', [['name', '常量'], ['type', 'String'], ['format', ''], ['currency', ''], ['decimal', ''], ['group', ''], ['nullif', ''], ['length', '-1'], ['precision', '-1'], ['set_empty_string', 'N']]]]]],
      RowGenerator: [['fields', [['field', [['name', '字段1'], ['type', 'String'], ['format', ''], ['currency', ''], ['decimal', ''], ['group', ''], ['nullif', ''], ['length', '-1'], ['precision', '-1'], ['set_empty_string', 'N']]]]], ['limit', '10'], ['never_ending', 'N']],
      JSONOutput: [['outputValue', ''], ['jsonBloc', ''], ['nrRowsInBloc', '0'], ['operation_type', 'outputvalue'], ['compatibility_mode', 'N'], ['encoding', 'UTF-8'], ['AddToResult', 'N'], ['file', [['name', ''], ['extention', 'json'], ['append', 'N'], ['split', 'N'], ['haspartno', 'N'], ['add_date', 'N'], ['add_time', 'N'], ['create_parent_folder', 'N'], ['DoNotOpenNewFileInit', 'N'], ['servlet_output', 'N']]], ['fields', []]],
      XMLOutput: [['file', [['name', ''], ['extention', 'xml']]], ['fields', []]],
      CSVOutput: [['file', [['name', '']]], ['separator', ','], ['enclosure', '"'], ['header', 'Y'], ['encoding', 'UTF-8'], ['fields', []]],
      ExcelWriterTransform: [['file', [['name', '']]], ['sheet', [['name', 'Sheet1']]], ['fields', []]],
      CSVInput: [['filename', ''], ['filename_field', ''], ['rownum_field', ''], ['include_filename', 'N'], ['separator', ','], ['enclosure', '"'], ['header', 'Y'], ['encoding', 'UTF-8'], ['file_format', 'mixed'], ['fields', []]],
      TextFileInput: [['file', [['name', ''], ['file_required', 'N']]], ['separator', ','], ['enclosure', '"'], ['header', 'Y'], ['encoding', 'UTF-8'], ['fields', []]],
      JSONInput: [['file', [['name', ''], ['file_required', 'N']]], ['fields', []]],
      GetXMLData: [['file', [['name', ''], ['filemask', ''], ['exclude_filemask', ''], ['file_required', 'N'], ['include_subfolders', 'N']]], ['include', ''], ['include_field', ''], ['rownum', 'N'], ['rownum_field', ''], ['addresultfile', 'N'], ['namespaceaware', 'N'], ['ignorecomments', 'N'], ['readurl', 'N'], ['validating', 'N'], ['usetoken', 'N'], ['IsIgnoreEmptyFile', 'N'], ['doNotFailIfNoFile', 'N'], ['encoding', 'UTF-8'], ['limit', '0'], ['loopxpath', ''], ['IsInFields', 'N'], ['IsAFile', 'N'], ['XmlField', ''], ['prunePath', 'N'], ['fields', []]],
      ExcelInput: [['file', [['name', '']]], ['fields', []]],
      Unique: [['compare', [['field', [['name', ''], ['casesensitive', 'N']]]]]],
      GroupBy: [['all_rows', 'N'], ['ignore_aggregate', 'N'], ['field_ignore', ''], ['directory', '%%java.io.tmpdir%%'], ['prefix', 'grp'], ['add_linenr', 'N'], ['linenr_fieldname', ''], ['give_back_row', 'N'], ['group', []], ['fields', []]],
      SortRows: [['directory', '%%java.io.tmpdir%%'], ['prefix', 'out'], ['sort_size', '1000000'], ['free_memory', ''], ['compress', 'N'], ['unique_rows', 'N'], ['fields', [['field', [['name', ''], ['ascending', 'Y'], ['case_sensitive', 'N']]]]]],
      SwitchCase: [['fieldname', ''], ['use_contains', 'N'], ['case_value_type', 'Integer'], ['case_value_format', ''], ['case_value_decimal', ''], ['case_value_group', ''], ['default_target_step', ''], ['cases', [['case', [['value', ''], ['target_step', '']]]]]],
      ValueMapper: [['field_to_use', ''], ['target_field', ''], ['non_match_default', ''], ['fields', [['field', [['source_value', ''], ['target_value', '']]]]]],
      InsertUpdate: [['connection', ''], ['commit', '1000'], ['update_bypassed', 'N'], ['lookup', [['schema', ''], ['table', ''], ['key', [['name', ''], ['field', ''], ['condition', '='], ['name2', '']]], ['value', [['name', ''], ['rename', ''], ['update', 'Y']]]]]],
      Update: [['connection', ''], ['commit', '1000'], ['use_batch', 'N'], ['skip_lookup', 'Y'], ['error_ignored', 'N'], ['ignore_flag_field', ''], ['lookup', [['schema', ''], ['table', ''], ['key', [['name', ''], ['field', ''], ['condition', '='], ['name2', '']]], ['value', [['name', ''], ['rename', ''], ['update', 'Y']]]]]],
      Delete: [['connection', ''], ['commit', '1000'], ['lookup', [['schema', ''], ['table', ''], ['key', [['name', ''], ['field', ''], ['condition', '='], ['name2', '']]]]]],
      MergeJoin: [['join_type', 'INNER'], ['step1', ''], ['step2', ''], ['keys', [['key', [['name', ''], ['name2', '']]]]]],
      JoinRows: [['compare', [['condition', [['negated', 'N'], ['leftvalue', ''], ['function', 'equal'], ['rightvalue', '']]]]], ['join_type', 'INNER'], ['keys', [['key', [['name', ''], ['name2', '']]]]]],
      SystemInfo: [['fields', [['field', [['name', ''], ['type', '']]]]]],
      StreamLookup: [['from', ''], ['input_sorted', 'N'], ['preserve_memory', 'N'], ['sorted_list', 'N'], ['integer_pair', 'N'], ['lookup', [['key', [['name', ''], ['field', '']]], ['value', [['name', ''], ['rename', ''], ['default', ''], ['type', 'String']]]]]],
      GetVariable: [['get', ''], ['fields', [['field', [['name', ''], ['variable', ''], ['type', '']]]]]],
      SetVariable: [['fields', [['field', [['name', ''], ['variable', ''], ['scope', ''], ['type', '']]]]]],
      WriteToLog: [['logmessage', ''], ['loglevel', ''], ['displayHeader', 'N'], ['log_field', '']],
      Abort: [['message', ''], ['always_log_rows', 'N'], ['row_threshold', '100']],
      JavaScript: [['script', '//Script here'], ['use_variables', 'N']],
      ExecSQL: [['connection', ''], ['sql', '']],
      TableExists: [['connection', ''], ['schema', ''], ['table', '']],
      SQLFileInput: [['connection', ''], ['sql', '']],
      SQLFileOutput: [['connection', ''], ['sql', '']],
      GetFileNames: [['file', [['name', ''], ['filemask', ''], ['exclude_filemask', ''], ['file_required', 'N'], ['include_subfolders', 'N']]], ['filterfile', ''], ['filterfilerow', ''], ['fields', [['field', [['name', ''], ['type', 'String']]]]]],
      GetRowsFromResult: [['fields', [['field', [['name', ''], ['type', 'String']]]]]],
      CopyRowsToResult: [['fields', [['field', [['name', ''], ['type', 'String']]]]]],
      SynchronizeAfterMerge: [['connection', ''], ['schema', ''], ['table', ''], ['commit', '1000'], ['lookup', [['schema', ''], ['table', ''], ['key', []], ['value', []]]]],
      PropertyInput: [['fields', []]],
      FixedInput: [['fields', []]],
      DatabaseLookup: [['connection', ''], ['cache', 'Y']],
      Script: [['script', ''], ['script_file', '']],
      GetTableNames: [['connection', ''], ['schema', '']],
    };

    const JOB_DEFAULTS = {
      TRANS: [['filename', ''], ['jobname', ''], ['directory', ''], ['wait_until_finished', 'Y'], ['pass_all_parameters', 'Y'], ['parameters', []]],
      JOB: [['jobname', ''], ['directory', ''], ['wait_until_finished', 'Y'], ['pass_all_parameters', 'Y'], ['parameters', []]],
      MAIL: [['server', ''], ['port', '25'], ['destination', ''], ['sender', ''], ['subject', ''], ['body', '']],
    };

    function appendSpec(doc, parent, spec) {
      for (const pair of spec) {
        const tag = pair[0];
        const val = pair[1];
        const el = doc.createElement(tag);
        parent.appendChild(el);
        if (Array.isArray(val)) appendSpec(doc, el, val);
        else el.textContent = String(val);
      }
    }

    function uniqueName(model, base) {
      const names = new Set(model.items.map((it) => it.name));
      if (!names.has(base)) return base;
      for (let i = 2; i < 10000; i++) {
        const n = base + ' ' + i;
        if (!names.has(n)) return n;
      }
      return base + ' ' + Date.now();
    }

    function createStepElement(doc, type, name, x, y, connName) {
      const el = doc.createElement('step');
      const basic = [['name', name], ['type', type], ['description', ''], ['distribute', 'Y'], ['custom_distribution', ''], ['copies', '1'], ['partitioning', [['method', 'none'], ['schema_name', '']]]];
      appendSpec(doc, el, basic);
      const spec = STEP_DEFAULTS[type];
      if (spec) {
        for (const pair of spec) {
          if (pair[0] === 'connection' && connName) {
            const c = doc.createElement('connection');
            c.textContent = connName;
            el.appendChild(c);
          } else appendSpec(doc, el, [pair]);
        }
      }
      const gui = doc.createElement('GUI');
      appendSpec(doc, gui, [['xloc', String(Math.round(x))], ['yloc', String(Math.round(y))], ['draw', 'Y']]);
      el.appendChild(gui);
      return el;
    }

    function createEntryElement(doc, type, name, x, y) {
      const actual = type === 'START' || type === 'SUCCESS' ? 'SPECIAL' : type;
      const el = doc.createElement('entry');
      appendSpec(doc, el, [['name', name], ['type', actual], ['description', ''], ['xloc', String(Math.round(x))], ['yloc', String(Math.round(y))], ['draw', 'Y']]);
      if (type === 'START') appendSpec(doc, el, [['start', 'Y'], ['repeat', 'N'], ['intervalSeconds', '0'], ['intervalMinutes', '0'], ['hour', '0'], ['minutes', '0'], ['weekDay', '1'], ['DayOfMonth', '1'], ['parallel', 'N']]);
      else if (type === 'SUCCESS') appendSpec(doc, el, [['success', 'Y']]);
      else if (JOB_DEFAULTS[type]) appendSpec(doc, el, JOB_DEFAULTS[type]);
      return el;
    }

    function addStep(doc, model, type, x, y) {
      const base = type === 'START' ? 'START' : type === 'SUCCESS' ? 'SUCCESS' : typeLabel(type);
      const name = uniqueName(model, base);
      const connName = model.connections && model.connections[0] ? model.connections[0].name : '';
      if (model.kind === 'kjb') {
        const entries = childEl(model.root, 'entries');
        const host = entries || model.root;
        const el = createEntryElement(doc, type, name, x, y);
        host.appendChild(el);
        return el;
      }
      const el = createStepElement(doc, type, name, x, y, connName);
      model.root.appendChild(el);
      return el;
    }

    function removeEl(el) {
      if (!el) return;
      if (el.parentNode && typeof el.parentNode.removeChild === 'function') el.parentNode.removeChild(el);
      else if (typeof el.remove === 'function') el.remove();
      else if (Array.isArray(el.parentNode && el.parentNode.children)) {
        const arr = el.parentNode.children;
        const i = arr.indexOf(el);
        if (i >= 0) arr.splice(i, 1);
      }
    }

    function hopHost(doc, model, create) {
      const root = model.root;
      for (const e of root.children) if (e.localName === 'hop') return root;
      const wrapperName = model.kind === 'kjb' ? 'hops' : 'order';
      let host = childEl(root, wrapperName);
      if (host || !create) return host;
      host = doc.createElement(wrapperName);
      const firstStep = root.children.find ? root.children.find((e) => e.localName === 'step') : null;
      if (model.kind === 'kjb') {
        const entries = childEl(root, 'entries');
        if (entries && typeof root.insertBefore === 'function') {
          const kids = [...root.children];
          const next = kids[kids.indexOf(entries) + 1] || null;
          root.insertBefore(host, next);
        } else root.appendChild(host);
      } else if (firstStep && typeof root.insertBefore === 'function') root.insertBefore(host, firstStep);
      else root.appendChild(host);
      return host;
    }

    function addHop(doc, model, from, to) {
      if (!from || !to) throw new Error('跳线需要起点和终点');
      if (from === to) throw new Error('起点和终点不能是同一个步骤');
      if (model.hops.some((hp) => hp.from === from && hp.to === to)) throw new Error('这两步之间的跳线已存在');
      const host = hopHost(doc, model, true);
      if (!host) throw new Error('找不到放置跳线的位置');
      const hop = doc.createElement('hop');
      appendSpec(doc, hop, [['from', from], ['to', to], ['enabled', 'Y']]);
      if (model.kind === 'kjb') appendSpec(doc, hop, [['evaluation', 'Y'], ['unconditional', 'N']]);
      host.appendChild(hop);
      return hop;
    }

    function deleteHopEl(hop) {
      removeEl(hop && hop.el);
    }

    function deleteItemEl(model, item) {
      if (!item) return;
      for (const hp of model.hops) {
        if (hp.from === item.name || hp.to === item.name) removeEl(hp.el);
      }
      removeEl(item.el);
    }

    function groupChildTag(el) {
      const kids = el && el.children ? [...el.children] : [];
      if (!kids.length) return '';
      const tag = kids[0].localName;
      for (const k of kids) if (k.localName !== tag) return '';
      return tag;
    }

    function groupColumns(el) {
      const cols = [];
      for (const kid of el.children || []) {
        for (const c of kid.children || []) {
          if (cols.indexOf(c.localName) < 0) cols.push(c.localName);
        }
      }
      return cols;
    }

    const GROUP_ROW_TAG = {
      fields: 'field',
      remove: 'field',
      meta: 'field',
      compare: 'condition',
      condition: 'condition',
      values: 'value',
      value: 'value',
      keys: 'key',
      key: 'key',
      aggregation: 'field',
      group: 'field',
      groupby: 'field',
      update: 'field',
      sort: 'field',
      case: 'case',
      parameter: 'parameter',
      parameters: 'parameter',
      attributes: 'attribute',
    };

    const GROUP_ROW_COLS = {
      fields: [['name', ''], ['rename', ''], ['type', 'String'], ['format', ''], ['nullif', 'N'], ['length', '-1'], ['precision', '-1'], ['set_empty_string', 'N'], ['value', '']],
      remove: [['name', '']],
      meta: [['name', ''], ['rename', ''], ['type', ''], ['format', ''], ['length', '-1'], ['precision', '-1']],
      compare: [['negated', 'N'], ['leftvalue', ''], ['function', 'equal'], ['rightvalue', '']],
      condition: [['negated', 'N'], ['leftvalue', ''], ['function', 'equal'], ['rightvalue', '']],
      values: [['name', ''], ['rename', '']],
      value: [['name', ''], ['rename', '']],
      keys: [['name', ''], ['field', '']],
      key: [['name', ''], ['field', '']],
      aggregation: [['aggregate', ''], ['subject', ''], ['type', '']],
      group: [['name', '']],
      update: [['name', '']],
      sort: [['name', ''], ['ascending', 'Y'], ['case_sensitive', 'N']],
      case: [['value', ''], ['target', '']],
    };

    function clearXmlText(el) {
      if (el.children && el.children.length) {
        for (const c of [...el.children]) clearXmlText(c);
      } else el.textContent = '';
    }

    function collectItemElements(root, kind) {
      if (kind === 'ktr') {
        return [...root.children].filter((e) => e.localName === 'step');
      }
      const entries = childEl(root, 'entries');
      const scope = entries || root;
      return [...scope.children].filter((e) => e.localName === 'entry');
    }

    function collectHopElements(root) {
      const out = [];
      for (const e of root.children) {
        if (e.localName === 'hop') out.push(e);
        else if (e.localName === 'order' || e.localName === 'hops') {
          for (const c of e.children || []) if (c.localName === 'hop') out.push(c);
        }
      }
      return out;
    }

    function buildModel(doc, kind, fileName) {
      const root = doc.documentElement;
      const itemEls = collectItemElements(root, kind);
      const items = itemEls.map((el, idx) => {
        const pos = getPos(el);
        return {
          idx,
          el,
          name: getText(el, 'name', ''),
          type: getText(el, 'type', ''),
          description: getText(el, 'description', ''),
          x: pos.x,
          y: pos.y,
        };
      });
      const hops = collectHopElements(root).map((el) => ({
        el,
        from: getText(el, 'from', ''),
        to: getText(el, 'to', ''),
        enabled: getText(el, 'enabled', 'Y').trim().toUpperCase() !== 'N',
      }));
      const connScope = childEl(root, 'connections') || root;
      const connections = [...connScope.children].filter((e) => e.localName === 'connection').map((el) => ({
        el,
        name: getText(el, 'name', ''),
        server: getText(el, 'server', ''),
        database: getText(el, 'database', ''),
        port: getText(el, 'port', ''),
        username: getText(el, 'username', ''),
      }));
      return { doc, root, kind, fileName, items, hops, connections };
    }

    function parseKettleText(text, fileName) {
      const doc = new DOMParser().parseFromString(text, 'application/xml');
      const err = doc.getElementsByTagName('parsererror')[0];
      if (err) throw new Error('XML 解析失败：' + String(err.textContent || '').replace(/\s+/g, ' ').slice(0, 160));
      const root = doc.documentElement;
      const tag = root && root.localName;
      const kind = tag === 'transformation' ? 'ktr' : tag === 'job' ? 'kjb' : null;
      if (!kind) throw new Error('不是有效的 Kettle 文件（根节点应为 transformation 或 job）');
      return buildModel(doc, kind, fileName);
    }

    function renameRefs(model, oldName, newName) {
      for (const hop of model.hops) {
        for (const tag of ['from', 'to']) {
          const x = childEl(hop.el, tag);
          if (x && x.textContent === oldName) x.textContent = newName;
        }
      }
      const order = childEl(model.root, 'order');
      if (order) {
        for (const oh of order.children) {
          if (oh.localName !== 'hop') continue;
          for (const tag of ['from', 'to']) {
            const x = childEl(oh, tag);
            if (x && x.textContent === oldName) x.textContent = newName;
          }
        }
      }
      for (const tag of ['send_true_to', 'send_false_to']) {
        let els = [];
        try {
          els = Array.from(model.root.getElementsByTagName(tag));
        } catch (err) {
          els = [];
        }
        for (const x of els) {
          if (x.textContent === oldName) x.textContent = newName;
        }
      }
    }

    function autoLayout(doc, model) {
      const names = model.items.map((i) => i.name);
      const depth = new Map();
      const getDepth = (n, seen) => {
        if (depth.has(n)) return depth.get(n);
        if (seen.has(n)) return 0;
        seen.add(n);
        let d = 0;
        for (const hp of model.hops) {
          if (hp.to === n && hp.from !== n) d = Math.max(d, getDepth(hp.from, seen) + 1);
        }
        depth.set(n, d);
        return d;
      };
      for (const n of names) getDepth(n, new Set());
      const rows = new Map();
      for (const it of model.items) {
        const d = depth.get(it.name) || 0;
        const arr = rows.get(d) || [];
        arr.push(it);
        rows.set(d, arr);
      }
      const ds = [...rows.keys()].sort((a, b) => a - b);
      for (const d of ds) {
        rows.get(d).forEach((it, i) => setPos(doc, it, 80 + d * 250, 90 + i * 130));
      }
    }

    // --------------------------------------------------------- SQL test data

    const SAMPLE_NAMES = ['张三', '李四', '王五', '赵六', '钱七', '孙八', '周九', '吴十'];
    const SAMPLE_DEPTS = ['内科', '外科', '儿科', '妇产科'];
    const SAMPLE_STATUS = ['A', 'B', 'C'];

    function fmtDateTime(d) {
      const p = (n) => String(n).padStart(2, '0');
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
    }

    function sampleValue(col, i) {
      const n = String(col || '').toLowerCase();
      if (/时间|日期|time|date/.test(n)) {
        const d = new Date(2026, 11, 20, 8, 0, 0);
        d.setHours(d.getHours() - i);
        return fmtDateTime(d);
      }
      if (/(姓名|name)/.test(n)) return SAMPLE_NAMES[i % SAMPLE_NAMES.length];
      if (/(性别|sex|gender)/.test(n)) return i % 2 === 0 ? '男' : '女';
      if (/(金额|费用|价格|单价|总额|amount|price|fee|total|cost|money)/.test(n)) {
        return String(50 + i * 15) + '.50';
      }
      if (/(科室|dept)/.test(n)) return SAMPLE_DEPTS[i % SAMPLE_DEPTS.length];
      if (/(状态|类型|类别|status|state|type|flag)/.test(n)) return SAMPLE_STATUS[i % SAMPLE_STATUS.length];
      if (/(年龄|age)/.test(n)) return String(30 + (i % 20));
      if (/(id|编号|编码|code|no|号|seq|num|count|数量|qty)/.test(n)) return String(1000 + i * 7);
      return String(col || 'col') + '-' + (i + 1);
    }

    function generateRows(cols, count) {
      const rows = [];
      for (let i = 0; i < count; i++) {
        const row = {};
        for (const c of cols) row[c] = sampleValue(c, i);
        rows.push(row);
      }
      return rows;
    }

    function parseSelectColumns(sql) {
      if (!sql) return [];
      let s = String(sql).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ').trim();
      const m = /select\s+([\s\S]+?)\s+from\s/i.exec(s);
      if (!m) return [];
      let cols = m[1].trim();
      cols = cols.replace(/^distinct\s+/i, '');
      const parts = [];
      let depth = 0;
      let cur = '';
      let q = null;
      for (const ch of cols) {
        if (q) {
          cur += ch;
          if (ch === q) q = null;
          continue;
        }
        if (ch === "'" || ch === '"' || ch === '`') {
          q = ch;
          cur += ch;
          continue;
        }
        if (ch === '(') depth++;
        if (ch === ')') depth--;
        if (ch === ',' && depth === 0) {
          parts.push(cur);
          cur = '';
        } else cur += ch;
      }
      if (cur.trim()) parts.push(cur);
      const out = [];
      for (let p of parts) {
        p = p.trim();
        if (!p || p === '*' || /\.\*$/.test(p)) continue;
        p = p.replace(/\s+/g, ' ');
        let name = p;
        const asM = /\s+as\s+([`"\[]?[^`"\]\s,()]+[`"\]]?)\s*$/i.exec(p);
        if (asM) name = asM[1];
        else if (!/[()]/.test(p) && /\s/.test(p)) {
          const sp = /\s+([`"\[]?[^`"\]\s]+[`"\]]?)\s*$/.exec(p);
          if (sp && !/\./.test(sp[1])) name = sp[1];
        }
        name = name.replace(/^[`"\[]|[`"\]]$/g, '').replace(/^[^.]*\./, '');
        if (!name) continue;
        if (!out.includes(name)) out.push(name);
      }
      return out.slice(0, 16);
    }

    function fieldsOf(el, tag) {
      const g = childEl(el, tag);
      if (!g) return [];
      const out = [];
      for (const f of g.children) {
        if (f.localName !== 'field') continue;
        out.push({
          name: getText(f, 'name', ''),
          rename: getText(f, 'rename', ''),
          value: getText(f, 'value', ''),
          el: f,
        });
      }
      return out;
    }

    function parseFilterConditions(el) {
      const cmp = childEl(el, 'compare');
      if (!cmp) return [];
      const out = [];
      for (const c of cmp.children) {
        if (c.localName !== 'condition') continue;
        out.push({
          negated: getText(c, 'negated', 'N').trim().toUpperCase() === 'Y',
          left: getText(c, 'leftvalue', '') || getText(c, 'left_field', '') || getText(c, 'field', ''),
          fn: (getText(c, 'function', 'equal') || 'equal').trim().toLowerCase(),
          right: getText(c, 'rightvalue', '') || getText(c, 'right_field', ''),
        });
      }
      return out;
    }

    function evalCond(row, c) {
      const left = row[c.left];
      let right = c.right;
      const numericLiteral = /^[-+]?\d+(\.\d+)?$/.test(String(right).trim());
      if (!numericLiteral && Object.prototype.hasOwnProperty.call(row, right)) right = row[right];
      else if (numericLiteral) right = Number(right);
      else if (right === 'true' || right === 'false') right = right === 'true';
      const fn = c.fn;
      const ln = Number(left);
      const rn = Number(right);
      const sl = String(left === undefined || left === null ? '' : left);
      const sr = String(right === undefined || right === null ? '' : right);
      let res;
      if (fn === 'equal' || fn === '=' || fn === 'equals') res = sl === sr;
      else if (fn === 'not equal' || fn === 'not_equal' || fn === '<>' || fn === '!=') res = sl !== sr;
      else if (fn === 'greater' || fn === '>') res = ln > rn;
      else if (fn === 'lower' || fn === '<' || fn === 'less') res = ln < rn;
      else if (fn === 'greater equal' || fn === '>=') res = ln >= rn;
      else if (fn === 'lower equal' || fn === '<=') res = ln <= rn;
      else if (fn === 'contains' || fn === 'like') res = sr.length > 0 && sl.indexOf(sr) >= 0;
      else res = true;
      return c.negated ? !res : res;
    }

    function generateInputData(model, rowCount) {
      const out = [];
      for (const it of model.items) {
        if (it.type === 'TableInput') {
          const cols = parseSelectColumns(getText(it.el, 'sql', ''));
          out.push({
            name: it.name,
            type: it.type,
            columns: cols,
            rows: cols.length ? generateRows(cols, rowCount) : [],
            note: cols.length ? '' : '未从 SQL 解析出字段',
          });
        } else if (it.type === 'RowGenerator') {
          const cols = fieldsOf(it.el, 'fields').map((f) => f.name).filter(Boolean);
          out.push({
            name: it.name,
            type: it.type,
            columns: cols,
            rows: cols.length ? generateRows(cols, rowCount) : [],
            note: cols.length ? '' : '未配置字段',
          });
        }
      }
      return out;
    }

    function findCycle(model) {
      const byName = new Map();
      for (const it of model.items) if (!byName.has(it.name)) byName.set(it.name, it);
      const adj = new Map([...byName.keys()].map((n) => [n, []]));
      for (const hp of model.hops) {
        if (hp.enabled && byName.has(hp.from) && byName.has(hp.to) && hp.from !== hp.to) adj.get(hp.from).push(hp.to);
      }
      const color = new Map();
      const stack = [];
      let found = null;
      const dfs = (n) => {
        if (found) return;
        color.set(n, 1);
        stack.push(n);
        for (const m of adj.get(n) || []) {
          const c = color.get(m) || 0;
          if (c === 1) {
            found = [...stack.slice(stack.indexOf(m)), m].join(' → ');
            return;
          }
          if (c === 0) dfs(m);
          if (found) return;
        }
        stack.pop();
        color.set(n, 2);
      };
      for (const n of adj.keys()) if (!color.get(n)) dfs(n);
      return found;
    }

    function validateModel(model) {
      const problems = [];
      const names = new Set();
      const dups = new Set();
      for (const it of model.items) {
        const nm = (it.name || '').trim();
        if (!nm) problems.push({ level: 'error', text: '存在名称为空的步骤/条目' });
        else if (names.has(nm)) dups.add(nm);
        else names.add(nm);
        if (!(it.type || '').trim()) problems.push({ level: 'warn', text: '「' + (nm || '未命名') + '」没有类型' });
        if (it.type === 'TableInput' && !getText(it.el, 'sql', '').trim()) {
          problems.push({ level: 'error', text: '表输入「' + nm + '」没有 SQL' });
        }
        if (['TableOutput', 'InsertUpdate', 'Update', 'Delete'].indexOf(it.type) >= 0) {
          if (!getText(it.el, 'table', '').trim()) problems.push({ level: 'warn', text: '「' + nm + '」没有填写目标表' });
          if (!getText(it.el, 'connection', '').trim()) problems.push({ level: 'warn', text: '「' + nm + '」没有选择数据库连接' });
        }
        const conn = getText(it.el, 'connection', '').trim();
        if (conn && model.connections.length && !model.connections.some((c) => c.name === conn)) {
          problems.push({ level: 'warn', text: '「' + nm + '」引用的连接不存在：' + conn });
        }
      }
      for (const d of dups) problems.push({ level: 'error', text: '名称重复：' + d });
      if (!model.items.length) problems.push({ level: 'error', text: '文件中没有步骤/条目' });
      for (const hop of model.hops) {
        if (!names.has(hop.from)) problems.push({ level: 'error', text: '连线起点不存在：' + (hop.from || '(空)') });
        if (!names.has(hop.to)) problems.push({ level: 'error', text: '连线终点不存在：' + (hop.to || '(空)') });
      }
      if (model.items.length > 1 && names.size > 0) {
        const connected = new Set();
        for (const hop of model.hops) {
          if (hop.enabled) {
            connected.add(hop.from);
            connected.add(hop.to);
          }
        }
        const iso = [...names].filter((n) => !connected.has(n));
        if (iso.length) problems.push({ level: 'warn', text: '孤立的步骤（无连线）：' + iso.join('、') });
        const inputs = new Set(model.items.filter((it) => ['TableInput', 'RowGenerator', 'CSVInput', 'JSONInput', 'XMLInput', 'ExcelInput', 'GetVariable'].indexOf(it.type) >= 0).map((it) => it.name));
        const hasStart = model.items.some((it) => !model.hops.some((hp) => hp.enabled && hp.to === it.name));
        if (!hasStart) problems.push({ level: 'error', text: '找不到入口步骤（所有步骤都有入线，可能是环形图）' });
        if (inputs.size && ![...inputs].some((n) => !model.hops.some((hp) => hp.enabled && hp.to === n)) && !model.hops.some((hp) => hp.enabled && !names.has(hp.from))) {
          // 有输入类步骤但所有输入类步骤都有入线：可能是从中间开始的转换，仅提示
          problems.push({ level: 'warn', text: '所有输入类步骤都有入线，请确认转换入口是否正确' });
        }
      }
      if (model.kind === 'ktr' && model.items.some((it) => it.type === 'TableInput' || it.type === 'TableOutput') && !model.connections.length) {
        problems.push({ level: 'warn', text: '文件里没有数据库连接定义' });
      }
      const cycle = findCycle(model);
      if (cycle) problems.push({ level: 'error', text: '存在循环连线：' + cycle });
      if (!problems.length) problems.push({ level: 'ok', text: '校验通过，未发现问题' });
      return problems;
    }

    // ------------------------------------------------------- simulated runner

    function runStep(it, input, model, rowCount, outputs) {
      const el = it.el;
      const type = it.type;
      switch (type) {
        case 'TableInput': {
          const sql = getText(el, 'sql', '');
          let cols = parseSelectColumns(sql);
          if (!cols.length && sql.trim()) {
            cols = ['col_1', 'col_2', 'col_3'];
            return {
              rows: generateRows(cols, rowCount),
              status: 'warn',
              message: '无法从 SQL 解析字段（可能是 SELECT * 或含表前缀），已生成通用测试列 col_1..col_3',
            };
          }
          if (!cols.length) return { rows: [], status: 'warn', message: '未配置 SQL，未生成测试数据' };
          let limit = parseInt(getText(el, 'limit', '0'), 10) || 0;
          const n = limit > 0 ? Math.min(rowCount, limit) : rowCount;
          const rows = generateRows(cols, n);
          return { rows, status: 'ok', message: '生成 ' + rows.length + ' 行测试数据，字段：' + cols.join(', ') };
        }
        case 'RowGenerator': {
          const cols = fieldsOf(el, 'fields').map((f) => f.name).filter(Boolean);
          if (!cols.length) return { rows: [], status: 'warn', message: '未配置字段，未生成测试数据' };
          const rows = generateRows(cols, rowCount);
          return { rows, status: 'ok', message: '生成 ' + rows.length + ' 行测试数据，字段：' + cols.join(', ') };
        }
        case 'TableOutput':
        case 'InsertUpdate':
        case 'Update':
        case 'Delete': {
          const table = getText(el, 'table', '');
          return {
            rows: input,
            status: 'ok',
            message: '模拟' + typeLabel(type) + '：' + input.length + ' 行' + (table ? ' → ' + table : '') + '（不实际写库）',
          };
        }
        case 'FilterRows': {
          const conds = parseFilterConditions(el);
          if (!conds.length) return { rows: input, rejected: [], status: 'warn', message: '未解析到过滤条件，全部按“真”通过' };
          const yes = [];
          const no = [];
          for (const row of input) {
            (conds.every((c) => evalCond(row, c)) ? yes : no).push(row);
          }
          return {
            rows: yes,
            rejected: no,
            status: 'ok',
            message: '通过 ' + yes.length + ' 行，拒绝 ' + no.length + ' 行（条件：' + conds.map((c) => c.left + ' ' + c.fn + ' ' + c.right).join(' 且 ') + '）',
          };
        }
        case 'SelectValues': {
          const fdefs = fieldsOf(el, 'fields');
          const removeDef = childEl(el, 'remove');
          const removes = [];
          if (removeDef) {
            for (const f of removeDef.children) {
              const n = f.localName === 'field' ? getText(f, 'name', '') : getText(removeDef, 'name', '');
              if (n) removes.push(n);
            }
          }
          const rows = input.map((row) => {
            let out = { ...row };
            if (fdefs.length) {
              out = {};
              for (const f of fdefs) {
                if (f.name in row) out[f.rename || f.name] = row[f.name];
              }
            }
            for (const r of removes) delete out[r];
            return out;
          });
          return {
            rows,
            status: 'ok',
            message: fdefs.length ? '已选择/重命名 ' + fdefs.length + ' 个字段' : removes.length ? '已移除字段：' + removes.join(', ') : '直通',
          };
        }
        case 'Constant': {
          const defs = fieldsOf(el, 'fields');
          const add = {};
          for (const f of defs) add[f.name] = f.value;
          const rows = input.length ? input.map((r) => ({ ...r, ...add })) : [add];
          return { rows, status: 'ok', message: '添加常量字段：' + (Object.keys(add).join(', ') || '（无）') };
        }
        case 'SortRows': {
          const defs = fieldsOf(el, 'fields').map((f) => ({ name: f.name, asc: getText(f.el, 'ascending', 'Y').trim().toUpperCase() !== 'N' }));
          if (!defs.length) return { rows: input, status: 'warn', message: '未配置排序字段，直通' };
          const rows = [...input].sort((a, b) => {
            for (const d of defs) {
              const x = a[d.name];
              const y = b[d.name];
              if (x === y) continue;
              const r = x > y ? 1 : -1;
              return d.asc ? r : -r;
            }
            return 0;
          });
          return { rows, status: 'ok', message: '按 ' + defs.map((d) => d.name + (d.asc ? ' ↑' : ' ↓')).join('、') + ' 排序' };
        }
        case 'StreamLookup': {
          const source = getText(el, 'from', '').trim();
          const lookup = childEl(el, 'lookup');
          const keys = [];
          if (lookup) {
            for (const k of lookup.children) {
              if (k.localName !== 'key') continue;
              const name = getText(k, 'name', '');
              const field = getText(k, 'field', '');
              if (name) keys.push({ name, field: field || name });
            }
          }
          const outDefs = fieldsOf(el, 'fields');
          if (!source || !keys.length || !outDefs.length) {
            return { rows: input, status: 'warn', message: '流查询缺少来源步骤、键或输出字段，按直通处理' };
          }
          if (!outputs.has(source)) {
            return { rows: input, status: 'warn', message: '流查询来源步骤「' + source + '」尚未执行或不存在，按直通处理' };
          }
          const srcRows = outputs.get(source) || [];
          const idx = new Map();
          for (const r of srcRows) {
            const k = keys.map((kk) => String(r[kk.field] === undefined ? '' : r[kk.field])).join('\u001f');
            if (!idx.has(k)) idx.set(k, r);
          }
          let hit = 0;
          const rows = input.map((row) => {
            const k = keys.map((kk) => String(row[kk.name] === undefined ? '' : row[kk.name])).join('\u001f');
            const m = idx.get(k);
            if (m) hit++;
            const out = { ...row };
            for (const f of outDefs) {
              const nm = f.rename || f.name;
              out[nm] = m && m[f.name] !== undefined ? m[f.name] : getText(f.el, 'default', '');
            }
            return out;
          });
          return { rows, status: 'ok', message: '按 ' + keys.map((kk) => kk.name + '=' + kk.field).join('、') + ' 查询「' + source + '」，命中 ' + hit + ' / ' + input.length + ' 行' };
        }
        case 'Dummy':
          return { rows: [], status: 'ok', message: '空操作，输出 0 行' };
        default:
          if (/Input|Reader/.test(type)) {
            return { rows: [], status: 'warn', message: '该文件/接口输入步骤尚未建模（不读取外部文件），输出 0 行' };
          }
          if (/Output|Writer/.test(type)) {
            return { rows: input, status: 'warn', message: '该输出步骤尚未建模，按直通处理（不写外部目标）' };
          }
          return { rows: input, status: 'warn', message: '该步骤类型尚未建模，按直通处理' };
      }
    }

    function runTest(model, rowCount) {
      const items = model.items;
      const hops = model.hops;
      const byName = new Map();
      const duplicate = [];
      for (const it of items) {
        if (!it.name) continue;
        if (byName.has(it.name)) duplicate.push(it.name);
        else byName.set(it.name, it);
      }
      const names = [...byName.keys()];
      const outHops = new Map(names.map((n) => [n, []]));
      const indeg = new Map(names.map((n) => [n, 0]));
      for (const hp of hops) {
        if (!hp.enabled) continue;
        if (!byName.has(hp.from) || !byName.has(hp.to) || hp.from === hp.to) continue;
        outHops.get(hp.from).push(hp);
        indeg.set(hp.to, indeg.get(hp.to) + 1);
      }
      const queue = names.filter((n) => indeg.get(n) === 0);
      const order = [];
      while (queue.length) {
        const n = queue.shift();
        order.push(n);
        for (const hp of outHops.get(n)) {
          const d = hp.to;
          indeg.set(d, indeg.get(d) - 1);
          if (indeg.get(d) === 0) queue.push(d);
        }
      }
      const cycle = order.length !== names.length;
      for (const n of names) if (!order.includes(n)) order.push(n);
      const inbox = new Map(names.map((n) => [n, []]));
      const outputs = new Map();
      const steps = [];
      for (const n of order) {
        const it = byName.get(n);
        const input = inbox.get(n) || [];
        const t0 = Date.now();
        let outcome;
        try {
          outcome = runStep(it, input, model, rowCount, outputs);
        } catch (err) {
          outcome = { rows: [], status: 'error', message: '执行出错：' + (err && err.message ? err.message : String(err)) };
        }
        const ms = Date.now() - t0;
        const rows = outcome.rows || [];
        outputs.set(n, rows);
        const res = {
          name: n,
          type: it.type,
          label: typeLabel(it.type),
          status: outcome.status || 'ok',
          message: outcome.message || '',
          inputCount: input.length,
          outputCount: rows.length,
          preview: rows.slice(0, 5),
          rows,
          ms,
        };
        steps.push(res);
        const outs = outHops.get(n) || [];
        if (it.type === 'FilterRows' && outcome.rejected) {
          if (outs[0]) inbox.get(outs[0].to).push(...rows);
          if (outs[1]) inbox.get(outs[1].to).push(...(outcome.rejected || []));
        } else {
          for (const hp of outs) inbox.get(hp.to).push(...rows);
        }
      }
      const errors = duplicate.map((d) => '步骤名重复：' + d);
      if (cycle) errors.push('存在循环连线，试跑按近似顺序执行');
      if (!items.length) errors.push('没有可试跑的步骤');
      return {
        steps,
        ok: !cycle && !duplicate.length && !!items.length && steps.every((s) => s.status !== 'error'),
        cycle,
        errors,
        rowCount,
      };
    }

    // ------------------------------------------------------------ misc helpers

    function clampInt(v, min, max, def) {
      const n = parseInt(v, 10);
      if (Number.isNaN(n)) return def;
      return Math.max(min, Math.min(max, n));
    }

    function downloadText(name, text) {
      const blob = new Blob([text], { type: 'application/xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    }

    const STYLE = `
.kettle-root { container-type: inline-size; display: flex; flex-direction: column; height: 100%; min-height: 320px; flex: 1 1 auto; background: var(--dsw-alias-bg-base, #ffffff); color: var(--dsw-alias-label-primary, #1f2328); font-size: 13px; line-height: 1.45; }
.kettle-root * { box-sizing: border-box; }
.kettle-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 8px 10px; border-bottom: 1px solid var(--dsw-alias-border-l1, #e5e7eb); background: var(--dsw-alias-bg-layer-1, #f8fafc); flex: 0 0 auto; }
.kettle-title { font-weight: 600; margin-right: auto; white-space: nowrap; }
.kettle-badge { font-size: 11px; padding: 1px 6px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l2, #d0d7de); color: var(--dsw-alias-label-tertiary, #64748b); white-space: nowrap; }
.kettle-file { font-size: 11px; color: var(--dsw-alias-label-tertiary, #64748b); max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kettle-btn { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border: 1px solid var(--dsw-alias-border-l2, #cbd5e1); border-radius: 6px; background: var(--dsw-alias-bg-layer-2, #ffffff); color: var(--dsw-alias-label-primary, #1f2328); font-size: 12px; font-family: inherit; cursor: pointer; white-space: nowrap; }
.kettle-btn:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(15, 23, 42, 0.06)); }
.kettle-btn:disabled { opacity: 0.5; cursor: default; }
.kettle-btn-primary { background: var(--dsw-alias-button-primary-fill, #2563eb); border-color: var(--dsw-alias-button-primary-fill, #2563eb); color: var(--dsw-alias-label-on-color, #ffffff); }
.kettle-btn-primary:hover { background: var(--dsw-alias-button-primary-hover, #1d4ed8); }
.kettle-error { padding: 6px 10px; background: var(--dsw-alias-bg-layer-1, #fef2f2); color: var(--dsw-alias-state-error-primary, #b91c1c); border-bottom: 1px solid var(--dsw-alias-border-l1, #e5e7eb); font-size: 12px; white-space: pre-wrap; }
.kettle-main { display: flex; flex: 1 1 auto; min-height: 0; min-width: 0; }
.kettle-canvas { position: relative; flex: 1 1 auto; min-width: 0; min-height: 160px; overflow: hidden; background-color: var(--dsw-alias-bg-base, #ffffff); cursor: default; touch-action: none; user-select: none; }
.kettle-world { position: absolute; left: 0; top: 0; transform-origin: 0 0; pointer-events: none; }
.kettle-node { position: absolute; pointer-events: auto; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 4px 2px 2px; border: 1px solid transparent; border-radius: 8px; background: transparent; cursor: grab; overflow: visible; }
.kettle-node:hover { background: rgba(15, 23, 42, 0.04); border-color: var(--dsw-alias-border-l1, #e5e7eb); }
.kettle-node-selected { background: rgba(37, 99, 235, 0.07); border-color: var(--dsw-alias-brand-primary, #2563eb); }
.kettle-node-icon { width: 40px; height: 40px; flex: none; display: flex; align-items: center; justify-content: center; border: 1px solid; border-radius: 9px; font-weight: 700; font-size: 11px; letter-spacing: -0.2px; line-height: 1; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.10), inset 0 -6px 8px rgba(15, 23, 42, 0.05); }
.kettle-node-name { font-size: 11px; line-height: 1.25; max-width: 128px; text-align: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-primary, #1f2328); }
.kettle-hops { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; }
.kettle-hop > path { stroke: #4a6fa5; fill: none; stroke-width: 1.5; stroke-linejoin: round; }
.kettle-hop > path.kettle-hop-hit { stroke: transparent; stroke-width: 14; pointer-events: stroke; cursor: pointer; }
.kettle-hop:hover > path:not(.kettle-hop-hit) { stroke: #2563eb; }
.kettle-hop-sel > path:not(.kettle-hop-hit) { stroke: #2563eb; stroke-width: 2; }
.kettle-hop-off > path:not(.kettle-hop-hit) { stroke: #dc2626; }
.kettle-link-preview { fill: none; stroke: #2563eb; stroke-width: 1.6; stroke-dasharray: 5 4; pointer-events: none; }
.kettle-palette-title { font-size: 11px; font-weight: 700; color: var(--dsw-alias-label-secondary, #475569); margin: 2px 2px 6px; letter-spacing: 0.02em; }
.kettle-hop-off > text { opacity: 0.9; }
.kettle-hop > circle, .kettle-hop text, .kettle-hop > polygon { pointer-events: none; }
.kettle-hop text { user-select: none; }
.kettle-hop-arrow { fill: #4a6fa5; }
.kettle-hop-off .kettle-hop-arrow { fill: #dc2626; }
.kettle-node-link { position: absolute; right: -9px; top: 50%; margin-top: -9px; width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--dsw-alias-brand-primary, #2563eb); background: var(--dsw-alias-bg-base, #ffffff); color: var(--dsw-alias-brand-primary, #2563eb); font-size: 13px; line-height: 13px; text-align: center; font-weight: 700; cursor: crosshair; opacity: 0; pointer-events: none; transition: opacity 0.12s; z-index: 3; }
.kettle-node:hover .kettle-node-link, .kettle-node-selected .kettle-node-link { opacity: 1; pointer-events: auto; }
.kettle-node-link:hover { background: var(--dsw-alias-brand-primary, #2563eb); color: #ffffff; }
.kettle-link-line { stroke: var(--dsw-alias-brand-primary, #2563eb); stroke-width: 1.6; stroke-dasharray: 6 4; fill: none; pointer-events: none; }
.kettle-palette { width: 200px; flex: 0 0 200px; overflow-y: auto; padding: 8px; border-right: 1px solid var(--dsw-alias-border-l1, #e5e7eb); background: var(--dsw-alias-bg-layer-1, #f8fafc); font-size: 12px; }
.kettle-palette-search { width: 100%; margin-bottom: 6px; }
.kettle-palette-cat { margin: 8px 0 4px; font-size: 11px; font-weight: 700; color: var(--dsw-alias-label-secondary, #475569); }
.kettle-palette-item { display: flex; align-items: center; gap: 6px; width: 100%; padding: 4px 5px; margin-bottom: 2px; border: 1px solid transparent; border-radius: 5px; background: transparent; color: var(--dsw-alias-label-primary, #1f2328); font-size: 12px; font-family: inherit; text-align: left; cursor: pointer; }
.kettle-palette-item:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(15, 23, 42, 0.06)); border-color: var(--dsw-alias-border-l1, #e5e7eb); }
.kettle-palette-ico { width: 22px; height: 22px; flex: none; display: flex; align-items: center; justify-content: center; border: 1px solid; border-radius: 5px; font-size: 9px; font-weight: 700; }
.kettle-palette-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kettle-palette-empty { color: var(--dsw-alias-label-tertiary, #64748b); font-size: 11px; padding: 6px 2px; }
.kettle-props-table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 4px; }
.kettle-props-table th, .kettle-props-table td { border: 1px solid var(--dsw-alias-border-l1, #e5e7eb); padding: 1px; }
.kettle-props-table th { font-weight: 600; color: var(--dsw-alias-label-secondary, #475569); background: var(--dsw-alias-bg-layer-1, #f8fafc); padding: 2px 4px; white-space: nowrap; }
.kettle-props-table td input { width: 100%; min-width: 52px; padding: 2px 4px; border: 1px solid transparent; border-radius: 3px; background: transparent; color: var(--dsw-alias-label-primary, #1f2328); font-size: 11px; font-family: inherit; }
.kettle-props-table td input:focus { outline: none; border-color: var(--dsw-alias-brand-primary, #2563eb); background: var(--dsw-alias-bg-base, #ffffff); }
.kettle-props-table td.kettle-props-op { width: 22px; text-align: center; }
.kettle-row-del { border: none; background: none; color: #dc2626; cursor: pointer; font-size: 12px; padding: 0 2px; line-height: 1; }
.kettle-props-add { margin-top: 2px; }
.kettle-modal-mask { position: fixed; inset: 0; z-index: 9998; background: rgba(15, 23, 42, 0.36); display: flex; align-items: center; justify-content: center; }
.kettle-modal { width: 780px; max-width: 94vw; max-height: 88vh; display: flex; flex-direction: column; background: var(--dsw-alias-bg-layer-1, #ffffff); border: 1px solid var(--dsw-alias-border-l2, #cbd5e1); border-radius: 10px; box-shadow: 0 18px 50px rgba(15, 23, 42, 0.28); overflow: hidden; }
.kettle-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px; border-bottom: 1px solid var(--dsw-alias-border-l1, #e5e7eb); font-size: 13px; }
.kettle-modal .kettle-inspector { width: 100%; max-height: 68vh; border-left: none; background: transparent; }
.kettle-inspector { width: 300px; flex: 0 0 300px; overflow-y: auto; padding: 10px; border-left: 1px solid var(--dsw-alias-border-l1, #e5e7eb); background: var(--dsw-alias-bg-layer-1, #f8fafc); font-size: 12px; }
.kettle-pane-title { font-weight: 600; font-size: 12px; margin-bottom: 8px; color: var(--dsw-alias-label-secondary, #475569); }
.kettle-field { margin-bottom: 8px; }
.kettle-label { display: block; font-size: 11px; color: var(--dsw-alias-label-tertiary, #64748b); margin-bottom: 3px; }
.kettle-input { width: 100%; padding: 4px 6px; border: 1px solid var(--dsw-alias-border-l2, #cbd5e1); border-radius: 4px; background: var(--dsw-alias-bg-base, #ffffff); color: var(--dsw-alias-label-primary, #1f2328); font-size: 12px; font-family: inherit; }
.kettle-input:focus { outline: none; border-color: var(--dsw-alias-brand-primary, #2563eb); }
.kettle-input-sm { width: 62px; }
.kettle-code { width: 100%; padding: 5px 6px; border: 1px solid var(--dsw-alias-border-l2, #cbd5e1); border-radius: 4px; background: var(--dsw-alias-bg-base, #ffffff); color: var(--dsw-alias-label-primary, #1f2328); font-size: 11px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; resize: vertical; }
.kettle-group { margin-bottom: 8px; border: 1px solid var(--dsw-alias-border-l1, #e5e7eb); border-radius: 6px; padding: 4px 6px; background: var(--dsw-alias-bg-base, #ffffff); }
.kettle-group summary { cursor: pointer; font-size: 11px; color: var(--dsw-alias-label-secondary, #475569); }
.kettle-group textarea { margin-top: 4px; }
.kettle-muted { color: var(--dsw-alias-label-tertiary, #64748b); font-size: 11px; }
.kettle-kv { display: flex; justify-content: space-between; padding: 3px 0; border-bottom: 1px dashed var(--dsw-alias-border-l1, #e5e7eb); font-size: 12px; }
.kettle-bottom { display: flex; flex-direction: column; flex: 0 0 34%; min-height: 110px; max-height: 240px; border-top: 1px solid var(--dsw-alias-border-l1, #e5e7eb); background: var(--dsw-alias-bg-layer-1, #f8fafc); }
.kettle-tabs { display: flex; flex-wrap: wrap; gap: 2px; padding: 3px 8px; border-bottom: 1px solid var(--dsw-alias-border-l1, #e5e7eb); flex: 0 0 auto; }
.kettle-tab { border: none; border-bottom: 2px solid transparent; background: none; padding: 4px 8px; font-size: 12px; color: var(--dsw-alias-label-secondary, #475569); cursor: pointer; font-family: inherit; }
.kettle-tab-active { color: var(--dsw-alias-label-primary, #1f2328); border-bottom-color: var(--dsw-alias-brand-primary, #2563eb); }
.kettle-bottom-body { flex: 1 1 auto; overflow: auto; padding: 8px 10px; }
.kettle-pane-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; font-size: 12px; }
.kettle-issues { display: flex; flex-direction: column; gap: 4px; }
.kettle-issue { display: flex; gap: 6px; align-items: flex-start; font-size: 12px; }
.kettle-dot { width: 8px; height: 8px; border-radius: 50%; flex: none; margin-top: 5px; display: inline-block; }
.kettle-dot-ok { background: var(--dsw-alias-state-success-primary, #16a34a); }
.kettle-dot-warn { background: var(--dsw-alias-state-warn-primary, #d97706); }
.kettle-dot-error { background: var(--dsw-alias-state-error-primary, #dc2626); }
.kettle-result { border: 1px solid var(--dsw-alias-border-l1, #e5e7eb); border-radius: 6px; margin-bottom: 6px; background: var(--dsw-alias-bg-base, #ffffff); }
.kettle-result summary { display: flex; align-items: center; gap: 6px; padding: 4px 8px; cursor: pointer; font-size: 12px; flex-wrap: wrap; }
.kettle-result summary .kettle-dot { margin-top: 0; }
.kettle-result-name { font-weight: 600; }
.kettle-result-body { padding: 0 8px 8px 8px; }
.kettle-msg { font-size: 11px; color: var(--dsw-alias-label-secondary, #475569); margin: 4px 0 6px 0; white-space: pre-wrap; word-break: break-word; }
.kettle-tablewrap { overflow: auto; max-height: 160px; }
.kettle-table { border-collapse: collapse; font-size: 11px; width: 100%; }
.kettle-table th, .kettle-table td { border: 1px solid var(--dsw-alias-border-l1, #e5e7eb); padding: 2px 6px; text-align: left; white-space: nowrap; }
.kettle-table th { color: var(--dsw-alias-label-secondary, #475569); background: var(--dsw-alias-bg-layer-2, #ffffff); }
.kettle-gen { margin-bottom: 10px; }
.kettle-gen-head { display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; margin-bottom: 4px; font-size: 12px; }
.kettle-empty { flex: 1 1 auto; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 20px; text-align: center; }
.kettle-empty-title { font-size: 16px; font-weight: 600; }
.kettle-empty-drop { border: 1px dashed var(--dsw-alias-border-l2, #cbd5e1); border-radius: 10px; padding: 22px 18px; max-width: 360px; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.kettle-empty-drop-active { border-color: var(--dsw-alias-brand-primary, #2563eb); background: var(--dsw-alias-bg-layer-1, #f8fafc); }
.kettle-toast { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%); background: var(--dsw-alias-label-primary, #1f2328); color: var(--dsw-alias-label-on-color, #ffffff); padding: 6px 14px; border-radius: 999px; font-size: 12px; z-index: 9999; max-width: 80vw; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.kettle-dlg { width: 880px; max-width: 96vw; }
.kettle-dlg-title { display: flex; align-items: center; gap: 8px; padding: 8px 14px; border-bottom: 1px solid var(--dsw-alias-border-l1, #e5e7eb); background: var(--dsw-alias-bg-layer-2, #f1f5f9); font-size: 13px; }
.kettle-dlg-ico { width: 24px; height: 24px; flex: none; display: inline-flex; align-items: center; justify-content: center; border: 1px solid; border-radius: 6px; font-size: 11px; font-weight: 700; }
.kettle-dlg-x { margin-left: auto; border: none; background: none; cursor: pointer; font-size: 14px; color: var(--dsw-alias-label-secondary, #475569); padding: 2px 6px; border-radius: 4px; }
.kettle-dlg-x:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(15, 23, 42, 0.06)); }
.kettle-dlg-body { padding: 14px 18px; overflow: auto; display: flex; flex-direction: column; gap: 7px; }
.kettle-dlg-row { display: flex; align-items: center; gap: 8px; }
.kettle-dlg-lbl { width: 110px; flex: none; text-align: right; font-size: 12px; color: var(--dsw-alias-label-secondary, #475569); }
.kettle-dlg-ctl { display: flex; align-items: center; gap: 6px; flex: 1 1 auto; min-width: 0; flex-wrap: wrap; }
.kettle-dlg-ctl > .kettle-input { flex: 1 1 140px; min-width: 0; }
.kettle-dlg-ctl > .kettle-input-sm { flex: 0 0 90px; }
.kettle-dlg-check { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; cursor: pointer; white-space: nowrap; }
.kettle-dlg-inline-lbl { font-size: 12px; color: var(--dsw-alias-label-secondary, #475569); white-space: nowrap; }
.kettle-dlg-sec { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 8px; font-size: 12px; color: var(--dsw-alias-label-secondary, #475569); }
.kettle-dlg-tablewrap { overflow: auto; max-height: 200px; border: 1px solid var(--dsw-alias-border-l1, #e5e7eb); border-radius: 4px; background: var(--dsw-alias-bg-base, #ffffff); }
.kettle-dlg-table { border-collapse: collapse; width: 100%; font-size: 11px; }
.kettle-dlg-table th, .kettle-dlg-table td { border: 1px solid var(--dsw-alias-border-l1, #e5e7eb); padding: 0; text-align: left; }
.kettle-dlg-table th { padding: 3px 6px; font-weight: 600; color: var(--dsw-alias-label-secondary, #475569); background: var(--dsw-alias-bg-layer-1, #f8fafc); white-space: nowrap; }
.kettle-dlg-table td input, .kettle-dlg-table td select { width: 100%; min-width: 60px; padding: 4px 6px; border: none; background: transparent; color: var(--dsw-alias-label-primary, #1f2328); font-size: 11px; font-family: inherit; }
.kettle-dlg-table td input:focus, .kettle-dlg-table td select:focus { outline: none; background: var(--dsw-alias-bg-layer-1, #f8fafc); }
.kettle-dlg-num { width: 28px; padding: 0 6px !important; text-align: right !important; color: var(--dsw-alias-label-tertiary, #64748b); white-space: nowrap; }
.kettle-dlg-op { width: 24px; text-align: center !important; }
.kettle-dlg-help { margin-top: 6px; padding: 6px 8px; border-radius: 4px; background: var(--dsw-alias-bg-layer-1, #f8fafc); font-size: 11px; color: var(--dsw-alias-label-secondary, #475569); line-height: 1.6; }
.kettle-dlg-sql { margin-top: 6px; }
.kettle-dlg-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 14px; border-top: 1px solid var(--dsw-alias-border-l1, #e5e7eb); background: var(--dsw-alias-bg-layer-1, #f8fafc); }
.kettle-dlg-foot-right { display: flex; gap: 6px; }
@container (max-width: 760px) {
  .kettle-main { flex-direction: column; }
  .kettle-canvas { min-height: 220px; }
  .kettle-palette { width: auto; flex: 0 0 auto; max-height: 120px; border-right: none; border-bottom: 1px solid var(--dsw-alias-border-l1, #e5e7eb); display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
  .kettle-palette-cat { margin: 0 4px; }
  .kettle-palette-item { width: auto; margin: 0; }
  .kettle-inspector { width: auto; flex: 0 0 auto; max-height: 45%; border-left: none; border-top: 1px solid var(--dsw-alias-border-l1, #e5e7eb); }
  .kettle-bottom { flex: 0 0 auto; height: 150px; }
}
`;

    // ------------------------------------------------------------ UI components

    function RowTable({ rows }) {
      if (!rows || !rows.length) return h('div', { className: 'kettle-muted' }, '无数据');
      const cols = Object.keys(rows[0]).slice(0, 10);
      return h(
        'div',
        { className: 'kettle-tablewrap' },
        h(
          'table',
          { className: 'kettle-table' },
          h('thead', null, h('tr', null, cols.map((c) => h('th', { key: c }, c)))),
          h(
            'tbody',
            null,
            rows.slice(0, 5).map((r, i) =>
              h('tr', { key: i }, cols.map((c) => h('td', { key: c }, r[c] === undefined || r[c] === null ? '' : String(r[c]))))
            )
          )
        )
      );
    }

    function RawGroupEditor({ el, tag, onApply }) {
      return h(
        'details',
        { className: 'kettle-group' },
        h('summary', null, labelOf(tag) + '  ·  ' + tag),
        h('textarea', { className: 'kettle-code', rows: 6, defaultValue: serializeXml(el) }),
        h(
          'div',
          { style: { marginTop: 4 } },
          h(
            'button',
            {
              className: 'kettle-btn',
              onClick: (e) => {
                const details = e.currentTarget.closest('details');
                const ta = details ? details.querySelector('textarea') : null;
                if (ta) onApply(ta.value);
              },
            },
            '应用 XML'
          )
        )
      );
    }

    function ListGroupEditor({ groupTag, el, mutate }) {
      const rows = el && el.children ? [...el.children] : [];
      const cols = rows.length ? groupColumns(el) : (GROUP_ROW_COLS[groupTag] || [['name', '']]).map((p) => p[0]);
      const rowTag = (rows.length ? groupChildTag(el) : '') || GROUP_ROW_TAG[groupTag] || groupTag;
      return h(
        'div',
        { className: 'kettle-field' },
        h('label', { className: 'kettle-label' }, labelOf(groupTag) + '（' + rows.length + ' 行）'),
        rows.length
          ? h(
              'div',
              { style: { overflowX: 'auto' } },
              h(
                'table',
                { className: 'kettle-props-table' },
                h('thead', null, h('tr', null, cols.map((c) => h('th', { key: c }, labelOf(c))), h('th', { key: '_op' }, ''))),
                h(
                  'tbody',
                  null,
                  rows.map((row, ri) =>
                    h(
                      'tr',
                      { key: ri },
                      cols.map((c) =>
                        h(
                          'td',
                          { key: c },
                          h('input', {
                            type: 'text',
                            value: getText(row, c, ''),
                            title: labelOf(c),
                            onChange: (e) => mutate(() => setText(row, c, e.target.value)),
                          })
                        )
                      ),
                      h(
                        'td',
                        { className: 'kettle-props-op' },
                        h('button', { className: 'kettle-row-del', title: '删除这一行', onClick: () => mutate(() => removeEl(row)) }, '✕')
                      )
                    )
                  )
                )
              )
            )
          : h('div', { className: 'kettle-muted', style: { marginBottom: 4 } }, '（还没有内容）'),
        h(
          'button',
          {
            className: 'kettle-btn kettle-props-add',
            title: '在 ' + labelOf(groupTag) + ' 里增加一行',
            onClick: () =>
              mutate(() => {
                let row;
                if (rows.length) {
                  row = rows[rows.length - 1].cloneNode(true);
                  clearXmlText(row);
                } else {
                  row = el.ownerDocument.createElement(rowTag);
                  const pairs = GROUP_ROW_COLS[groupTag] || [['name', '']];
                  for (const pair of pairs) {
                    const c = el.ownerDocument.createElement(pair[0]);
                    c.textContent = pair[1];
                    row.appendChild(c);
                  }
                }
                el.appendChild(row);
              }),
          },
          '＋ 添加一行'
        )
      );
    }

    function Inspector({ model, item, hop, onField, onApplyGroup, onHopField, onHopToggle, mutate, onDeleteItem, onDeleteHop }) {
      if (hop) {
        const names = model.items.map((it) => it.name);
        return h(
          'div',
          { className: 'kettle-inspector' },
          h('div', { className: 'kettle-pane-title' }, '跳线属性'),
          h(
            'div',
            { className: 'kettle-field' },
            h('label', { className: 'kettle-label' }, '起点步骤'),
            h(
              'select',
              { className: 'kettle-input', value: hop.from, onChange: (e) => onHopField(hop, 'from', e.target.value) },
              names.map((n) => h('option', { key: n, value: n }, n))
            )
          ),
          h(
            'div',
            { className: 'kettle-field' },
            h('label', { className: 'kettle-label' }, '终点步骤'),
            h(
              'select',
              { className: 'kettle-input', value: hop.to, onChange: (e) => onHopField(hop, 'to', e.target.value) },
              names.map((n) => h('option', { key: n, value: n }, n))
            )
          ),
          h(
            'label',
            { className: 'kettle-field', style: { display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, cursor: 'pointer' } },
            h('input', { type: 'checkbox', checked: hop.enabled, onChange: (e) => onHopToggle(hop, e.target.checked) }),
            h('span', null, '启用跳线（Y）')
          ),
          h(
            'button',
            { className: 'kettle-btn', style: { borderColor: '#dc2626', color: '#dc2626' }, onClick: () => onDeleteHop(hop) },
            '删除跳线'
          ),
          h(
            'div',
            { className: 'kettle-muted', style: { marginTop: 8, lineHeight: 1.6 } },
            '绿色 ✓ 表示启用，红色 ✕ 表示禁用；箭头指向终点步骤。',
            h('br'),
            '也可以从步骤右侧的小圆点拖出连线到目标步骤。'
          )
        );
      }
      if (!item) {
        return h(
          'div',
          { className: 'kettle-inspector' },
          h('div', { className: 'kettle-pane-title' }, '文件概览'),
          h('div', { className: 'kettle-kv' }, h('span', null, '类型'), h('b', null, model.kind === 'ktr' ? '转换 (.ktr)' : '作业 (.kjb)')),
          h('div', { className: 'kettle-kv' }, h('span', null, '步骤/条目'), h('b', null, model.items.length)),
          h('div', { className: 'kettle-kv' }, h('span', null, '连线'), h('b', null, model.hops.length)),
          h('div', { className: 'kettle-kv' }, h('span', null, '连接'), h('b', null, model.connections.length)),
          h(
            'div',
            { className: 'kettle-muted', style: { marginTop: 10, lineHeight: 1.6 } },
            '从左侧列表点击即可添加步骤；把鼠标移到步骤上，从右侧圆点拖到另一个步骤可创建跳线。',
            h('br'),
            '点选步骤后在这里编辑属性，双击步骤打开完整属性窗口；点选跳线可启用/禁用。',
            h('br'),
            '拖动画布空白处平移，滚轮缩放，拖动步骤移动位置。'
          )
        );
      }

      const children = [...item.el.children];
      const hidden = new Set(['name', 'type', 'description', 'GUI', 'id', 'partitioning', 'distribute', 'custom_distribution', 'copies']);
      const primaryGroups = ['fields', 'remove', 'meta', 'compare', 'lookup', 'keys', 'key'];
      const isGroup = (el) => (el.children && el.children.length > 0) || primaryGroups.indexOf(el.localName) >= 0 || Object.prototype.hasOwnProperty.call(GROUP_ROW_COLS, el.localName);

      const renderLeaf = (el) => {
        const tag = el.localName;
        const value = el.textContent === undefined || el.textContent === null ? '' : String(el.textContent);
        if (tag === 'connection' && model.connections.length) {
          const has = model.connections.some((c) => c.name === value);
          return h(
            'select',
            { key: item.idx + ':' + tag, className: 'kettle-input', value, onChange: (e) => onField(item, tag, e.target.value) },
            has ? null : h('option', { value }, value || '（未选择）'),
            model.connections.map((c) => h('option', { key: c.name, value: c.name }, c.name))
          );
        }
        if (tag === 'sql' || value.length > 80) {
          return h('textarea', {
            key: item.idx + ':' + tag,
            className: 'kettle-code',
            rows: tag === 'sql' ? 5 : 3,
            value,
            onChange: (e) => onField(item, tag, e.target.value),
          });
        }
        if (tag === 'enabled' || tag === 'start' || tag === 'success' || tag === 'repeat' || tag === 'draw' || tag === 'truncate_table' || tag === 'use_batch' || tag === 'wait_until_finished' || tag === 'pass_all_parameters' || tag === 'variables_active' || tag === 'execute_each_row') {
          return h(
            'label',
            { key: item.idx + ':' + tag, style: { display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' } },
            h('input', {
              type: 'checkbox',
              checked: value.trim().toUpperCase() !== 'N' && value.trim() !== '',
              onChange: (e) => onField(item, tag, e.target.checked ? 'Y' : 'N'),
            }),
            h('span', null, labelOf(tag))
          );
        }
        return h('input', {
          key: item.idx + ':' + tag,
          className: 'kettle-input',
          type: 'text',
          value,
          onChange: (e) => onField(item, tag, e.target.value),
        });
      };

      const renderGroup = (el) => {
        const tag = el.localName;
        if (isGroup(el)) {
          const rowTag = (el.children && el.children.length ? groupChildTag(el) : '') || GROUP_ROW_TAG[tag];
          const listable = rowTag && (!el.children.length || groupChildTag(el)) && Object.prototype.hasOwnProperty.call(GROUP_ROW_COLS, tag) || (el.children.length && groupChildTag(el) && tag !== 'lookup' && tag !== 'key');
          if (listable) {
            return h(ListGroupEditor, { key: item.idx + ':' + tag, groupTag: tag, el, mutate });
          }
        }
        return h(RawGroupEditor, {
          key: item.idx + ':' + tag + ':' + serializeXml(el),
          el,
          tag,
          onApply: (text) => onApplyGroup(item, tag, text),
        });
      };

      const fieldBox = (tag, control) =>
        h('div', { key: 'f:' + tag, className: 'kettle-field' }, h('label', { className: 'kettle-label' }, labelOf(tag)), control);

      const existing = new Map(children.map((el) => [el.localName, el]));
      const primary = [];
      for (const tag of ['connection']) {
        if (existing.has(tag) && !hidden.has(tag)) primary.push(fieldBox(tag, renderLeaf(existing.get(tag))));
      }
      for (const tag of primaryGroups) {
        if (existing.has(tag)) {
          const el = existing.get(tag);
          if (isGroup(el)) primary.push(renderGroup(el));
        }
      }
      for (const tag of ['sql', 'table', 'schema', 'limit', 'commit']) {
        if (existing.has(tag) && !hidden.has(tag)) primary.push(fieldBox(tag, renderLeaf(existing.get(tag))));
      }
      const primaryTags = new Set(['connection', 'sql', 'table', 'schema', 'limit', 'commit', ...primaryGroups]);
      const rest = [];
      for (const el of children) {
        const tag = el.localName;
        if (hidden.has(tag) || primaryTags.has(tag)) continue;
        if (isGroup(el) && el.children.length > 0) rest.push(renderGroup(el));
        else if (isGroup(el)) rest.push(renderGroup(el));
        else rest.push(fieldBox(tag, renderLeaf(el)));
      }

      return h(
        'div',
        { className: 'kettle-inspector' },
        h('div', { className: 'kettle-pane-title' }, '步骤属性'),
        h(
          'div',
          { className: 'kettle-field' },
          h('label', { className: 'kettle-label' }, '名称'),
          h('input', { className: 'kettle-input', type: 'text', value: item.name, onChange: (e) => onField(item, 'name', e.target.value) })
        ),
        h(
          'div',
          { className: 'kettle-field' },
          h('div', { className: 'kettle-kv' }, h('span', null, '类型'), h('b', null, typeLabel(item.type) + ' (' + item.type + ')'))
        ),
        h(
          'div',
          { className: 'kettle-field' },
          h('label', { className: 'kettle-label' }, '描述'),
          h('input', { className: 'kettle-input', type: 'text', value: item.description, onChange: (e) => onField(item, 'description', e.target.value) })
        ),
        primary,
        rest.length
          ? h(
              'details',
              { className: 'kettle-group' },
              h('summary', null, '其余参数（' + rest.length + '）'),
              h('div', { style: { paddingTop: 6 } }, rest)
            )
          : null,
        h(
          'div',
          { style: { marginTop: 10, display: 'flex', gap: 6 } },
          h(
            'button',
            { className: 'kettle-btn', style: { borderColor: '#dc2626', color: '#dc2626' }, onClick: () => onDeleteItem(item) },
            '删除步骤'
          )
        )
      );
    }

    // ------------------------------------------------ Spoon-style step dialog

    const KEY_CONDS = ['=', '<>', '<', '<=', '>', '>=', 'LIKE', 'BETWEEN'];

    function incomingFields(model, item) {
      const byName = new Map();
      for (const it of model.items) if (!byName.has(it.name)) byName.set(it.name, it);
      const seen = new Set([item.name]);
      const queue = [];
      for (const hp of model.hops) {
        if (hp.enabled === false) continue;
        if (hp.to === item.name && byName.has(hp.from)) queue.push(byName.get(hp.from));
      }
      const out = [];
      const add = (n) => {
        if (n && out.indexOf(n) < 0) out.push(n);
      };
      while (queue.length) {
        const it = queue.shift();
        if (!it || seen.has(it.name)) continue;
        seen.add(it.name);
        if (it.type === 'TableInput') {
          for (const c of parseSelectColumns(getText(it.el, 'sql', ''))) add(c);
        }
        for (const f of fieldsOf(it.el, 'fields')) add(f.name || f.rename);
        for (const f of fieldsOf(it.el, 'meta')) add(f.rename || f.name);
        for (const hp of model.hops) {
          if (hp.enabled === false) continue;
          if (hp.to === it.name && byName.has(hp.from) && !seen.has(hp.from)) queue.push(byName.get(hp.from));
        }
      }
      return out;
    }

    function readUpdateDraft(el) {
      const lookup = childEl(el, 'lookup');
      const lk = (n, fb) => (lookup ? getText(lookup, n, fb) : fb === undefined ? '' : fb);
      const keys = [];
      const values = [];
      if (lookup) {
        for (const c of lookup.children) {
          if (c.localName === 'key') {
            keys.push({
              field: getText(c, 'field', ''),
              cond: getText(c, 'condition', '=') || '=',
              stream: getText(c, 'name', ''),
              stream2: getText(c, 'name2', ''),
            });
          } else if (c.localName === 'value') {
            values.push({ field: getText(c, 'name', ''), stream: getText(c, 'rename', '') });
          }
        }
      }
      return {
        name: getText(el, 'name', ''),
        connection: getText(el, 'connection', ''),
        schema: lk('schema', ''),
        table: lk('table', ''),
        commit: getText(el, 'commit', '1000'),
        batch: getText(el, 'use_batch', 'N').trim().toUpperCase() === 'Y',
        skip: getText(el, 'skip_lookup', 'N').trim().toUpperCase() === 'Y',
        ignore: getText(el, 'error_ignored', 'N').trim().toUpperCase() === 'Y',
        flag: getText(el, 'ignore_flag_field', ''),
        keys,
        values,
      };
    }

    function writeUpdateDraft(el, d) {
      const doc = el.ownerDocument;
      setText(el, 'name', String(d.name || '').trim() || getText(el, 'name', '未命名'));
      setText(el, 'connection', d.connection || '');
      setText(el, 'commit', String(d.commit === undefined || d.commit === null || d.commit === '' ? '1000' : d.commit));
      setText(el, 'use_batch', d.batch ? 'Y' : 'N');
      setText(el, 'skip_lookup', d.skip ? 'Y' : 'N');
      setText(el, 'error_ignored', d.ignore ? 'Y' : 'N');
      setText(el, 'ignore_flag_field', d.flag || '');
      let lookup = childEl(el, 'lookup');
      if (!lookup) {
        lookup = doc.createElement('lookup');
        const gui = childEl(el, 'GUI');
        if (gui) el.insertBefore(lookup, gui);
        else el.appendChild(lookup);
      }
      for (const c of Array.from(lookup.children)) {
        if (c.localName === 'schema' || c.localName === 'table' || c.localName === 'key' || c.localName === 'value') lookup.removeChild(c);
      }
      const add = (tag, text) => {
        const n = doc.createElement(tag);
        n.textContent = text;
        lookup.appendChild(n);
      };
      add('schema', d.schema || '');
      add('table', d.table || '');
      for (const k of d.keys) {
        if (!k.field && !k.stream && !k.stream2) continue;
        const kn = doc.createElement('key');
        for (const pair of [['name', k.stream || ''], ['field', k.field || ''], ['condition', k.cond || '='], ['name2', k.stream2 || '']]) {
          const n = doc.createElement(pair[0]);
          n.textContent = pair[1];
          kn.appendChild(n);
        }
        lookup.appendChild(kn);
      }
      for (const v of d.values) {
        if (!v.field && !v.stream) continue;
        const vn = doc.createElement('value');
        const n1 = doc.createElement('name');
        n1.textContent = v.field || '';
        vn.appendChild(n1);
        const n2 = doc.createElement('rename');
        n2.textContent = v.stream || '';
        vn.appendChild(n2);
        lookup.appendChild(vn);
      }
    }

    function updateSqlPreview(d) {
      const tbl = [d.schema, d.table].filter(Boolean).join('.') || 'table_name';
      const sets = d.values
        .filter((v) => v.field)
        .map((v) => v.field + ' = ?')
        .join(', ');
      const conds = d.keys
        .filter((k) => k.field)
        .map((k) => {
          const c = String(k.cond || '=').trim().toUpperCase();
          if (c === 'BETWEEN') return k.field + ' BETWEEN ? AND ?';
          return k.field + ' ' + (c || '=') + ' ?';
        })
        .join(' AND ');
      let sql = 'UPDATE ' + tbl + '\nSET ' + (sets || '<空>');
      if (conds) sql += '\nWHERE ' + conds;
      return sql + ';';
    }

    const FILTER_FUNCTIONS = [
      ['equal', '='],
      ['not_equal', '<>'],
      ['greater', '>'],
      ['greater_equal', '>='],
      ['lower', '<'],
      ['lower_equal', '<='],
      ['like', 'LIKE'],
      ['regex', 'REGEX'],
      ['is_null', 'IS NULL'],
      ['is_not_null', 'IS NOT NULL'],
      ['in_list', 'IN LIST'],
      ['contains', 'CONTAINS'],
      ['starts_with', 'STARTS WITH'],
      ['ends_with', 'ENDS WITH'],
    ];

    function readFilterDraft(el) {
      const conds = [];
      const cmp = childEl(el, 'compare');
      if (cmp) {
        for (const c of cmp.children) {
          if (c.localName !== 'condition') continue;
          conds.push({
            negated: getText(c, 'negated', 'N').trim().toUpperCase() === 'Y',
            left: getText(c, 'leftvalue', ''),
            fn: getText(c, 'function', 'equal') || 'equal',
            right: getText(c, 'rightvalue', ''),
          });
        }
      }
      return {
        name: getText(el, 'name', ''),
        description: getText(el, 'description', ''),
        trueTo: getText(el, 'send_true_to', ''),
        falseTo: getText(el, 'send_false_to', ''),
        conds,
      };
    }

    function writeFilterDraft(el, d) {
      const doc = el.ownerDocument;
      setText(el, 'name', String(d.name || '').trim() || getText(el, 'name', '过滤记录'));
      setText(el, 'description', d.description || '');
      setText(el, 'send_true_to', d.trueTo || '');
      setText(el, 'send_false_to', d.falseTo || '');
      let cmp = childEl(el, 'compare');
      if (!cmp) {
        cmp = doc.createElement('compare');
        const gui = childEl(el, 'GUI');
        if (gui) el.insertBefore(cmp, gui);
        else el.appendChild(cmp);
      }
      for (const c of Array.from(cmp.children)) cmp.removeChild(c);
      for (const c of d.conds) {
        if (!c.left && !c.right) continue;
        const cond = doc.createElement('condition');
        for (const pair of [
          ['negated', c.negated ? 'Y' : 'N'],
          ['leftvalue', c.left || ''],
          ['function', c.fn || 'equal'],
          ['rightvalue', c.right || ''],
        ]) {
          const n = doc.createElement(pair[0]);
          n.textContent = pair[1];
          cond.appendChild(n);
        }
        cmp.appendChild(cond);
      }
    }

    function FilterRowsStepDialog({ model, item, mutate, onSelect, onClose, onCancel }) {
      const [draft, setDraft] = useState(() => readFilterDraft(item.el));
      const targets = [];
      for (const hp of model.hops) {
        if (hp.from === item.name && targets.indexOf(hp.to) < 0) targets.push(hp.to);
      }
      const targetOpts = (cur) => {
        const list = targets.slice();
        if (cur && list.indexOf(cur) < 0) list.push(cur);
        return list;
      };
      const patch = (p) => setDraft((d) => Object.assign({}, d, p));
      const setCond = (i, f, v) =>
        setDraft((d) => Object.assign({}, d, { conds: d.conds.map((c, j) => (j === i ? Object.assign({}, c, { [f]: v }) : c)) }));
      const addCond = () => patch({ conds: draft.conds.concat([{ negated: false, left: '', fn: 'equal', right: '' }]) });
      const delCond = (i) => patch({ conds: draft.conds.filter((c, j) => j !== i) });

      const ok = () => {
        const newName = String(draft.name || '').trim() || item.name;
        mutate(() => {
          if (newName !== item.name) {
            const old = item.name;
            setText(item.el, 'name', newName);
            renameRefs(model, old, newName);
          }
          writeFilterDraft(item.el, draft);
        });
        onSelect(newName);
        onClose();
      };

      const row = (label, ...controls) =>
        h('div', { className: 'kettle-dlg-row' }, h('label', { className: 'kettle-dlg-lbl' }, label), h('div', { className: 'kettle-dlg-ctl' }, ...controls));

      const cellInput = (value, onChange) => h('input', { type: 'text', value: value || '', onChange: (e) => onChange(e.target.value) });

      const branchSelect = (cur, onChange, hint) =>
        h(
          'select',
          { className: 'kettle-input', value: cur, onChange: (e) => onChange(e.target.value) },
          h('option', { value: '' }, '（未选择）'),
          targetOpts(cur).map((n) => h('option', { key: n, value: n }, n)),
          targets.length ? null : h('option', { value: '__none__', disabled: true }, hint)
        );

      return h(
        'div',
        {
          className: 'kettle-modal kettle-dlg',
          onKeyDown: (e) => {
            if (e.key === 'Escape') (onCancel || onClose)();
          },
        },
        h(
          'div',
          { className: 'kettle-dlg-title' },
          h(
            'span',
            {
              className: 'kettle-dlg-ico',
              style: {
                color: categoryColor(item.type),
                borderColor: 'color-mix(in srgb, ' + categoryColor(item.type) + ' 55%, transparent)',
                background: 'color-mix(in srgb, ' + categoryColor(item.type) + ' 13%, #ffffff)',
              },
            },
            iconGlyph(item.type)
          ),
          h('b', null, typeLabel(item.type)),
          h('button', { className: 'kettle-dlg-x', title: '取消', onClick: () => (onCancel || onClose)() }, '✕')
        ),
        h(
          'div',
          { className: 'kettle-dlg-body' },
          row('步骤名称', h('input', { className: 'kettle-input', type: 'text', autoFocus: true, value: draft.name, onChange: (e) => patch({ name: e.target.value }) })),
          row('描述', h('input', { className: 'kettle-input', type: 'text', value: draft.description, onChange: (e) => patch({ description: e.target.value }) })),
          h('div', { className: 'kettle-dlg-sec' }, h('span', null, '比较（' + draft.conds.length + ' 行）'), h('button', { className: 'kettle-btn', onClick: addCond }, '＋ 添加一行')),
          h(
            'div',
            { className: 'kettle-dlg-tablewrap' },
            h(
              'table',
              { className: 'kettle-dlg-table' },
              h('thead', null, h('tr', null, ['#', '取反', '左值（字段）', '条件', '右值', ''].map((c, i) => h('th', { key: i }, c)))),
              h(
                'tbody',
                null,
                draft.conds.map((c, i) =>
                  h(
                    'tr',
                    { key: i },
                    h('td', { className: 'kettle-dlg-num' }, String(i + 1)),
                    h(
                      'td',
                      { style: { textAlign: 'center' } },
                      h('input', { type: 'checkbox', checked: c.negated, onChange: (e) => setCond(i, 'negated', e.target.checked) })
                    ),
                    h('td', null, cellInput(c.left, (v) => setCond(i, 'left', v))),
                    h(
                      'td',
                      null,
                      h(
                        'select',
                        { value: c.fn, onChange: (e) => setCond(i, 'fn', e.target.value) },
                        (FILTER_FUNCTIONS.some((p) => p[0] === c.fn) ? FILTER_FUNCTIONS : FILTER_FUNCTIONS.concat([[c.fn, c.fn]])).map((p) =>
                          h('option', { key: p[0], value: p[0] }, p[1])
                        )
                      )
                    ),
                    h('td', null, cellInput(c.right, (v) => setCond(i, 'right', v))),
                    h('td', { className: 'kettle-dlg-op' }, h('button', { className: 'kettle-row-del', title: '删除这一行', onClick: () => delCond(i) }, '✕'))
                  )
                )
              )
            )
          ),
          h('div', { className: 'kettle-dlg-sec' }, h('span', null, '分支目标（来自该步骤连出的跳线，需要新目标请先在画布上连跳线）')),
          row('真分支目标', branchSelect(draft.trueTo, (v) => patch({ trueTo: v }), '（该步骤还没有连出跳线）')),
          row('假分支目标', branchSelect(draft.falseTo, (v) => patch({ falseTo: v }), '（该步骤还没有连出跳线）'))
        ),
        h(
          'div',
          { className: 'kettle-dlg-foot' },
          h('button', { className: 'kettle-btn', onClick: () => (onCancel || onClose)() }, '取消(C)'),
          h('div', { className: 'kettle-dlg-foot-right' }, h('button', { className: 'kettle-btn kettle-btn-primary', onClick: ok }, '确定(O)'))
        )
      );
    }

    function UpdateStepDialog({ model, item, mutate, onSelect, onClose, onCancel, showToast }) {
      const [draft, setDraft] = useState(() => readUpdateDraft(item.el));
      const [sqlText, setSqlText] = useState('');
      const [help, setHelp] = useState(false);
      const conns = (model.connections || []).map((c) => c.name);
      const connOpts = conns.slice();
      if (draft.connection && connOpts.indexOf(draft.connection) < 0) connOpts.unshift(draft.connection);
      const inputFields = incomingFields(model, item);

      const patch = (p) => setDraft((d) => Object.assign({}, d, p));
      const setKey = (i, f, v) => setDraft((d) => Object.assign({}, d, { keys: d.keys.map((k, j) => (j === i ? Object.assign({}, k, { [f]: v }) : k)) }));
      const setVal = (i, f, v) => setDraft((d) => Object.assign({}, d, { values: d.values.map((k, j) => (j === i ? Object.assign({}, k, { [f]: v }) : k)) }));
      const addKey = () => setDraft((d) => Object.assign({}, d, { keys: d.keys.concat([{ field: '', cond: '=', stream: '', stream2: '' }]) }));
      const addVal = () => setDraft((d) => Object.assign({}, d, { values: d.values.concat([{ field: '', stream: '' }]) }));
      const delKey = (i) => setDraft((d) => Object.assign({}, d, { keys: d.keys.filter((k, j) => j !== i) }));
      const delVal = (i) => setDraft((d) => Object.assign({}, d, { values: d.values.filter((k, j) => j !== i) }));

      const getKeyFields = () => {
        if (!inputFields.length) {
          showToast('没从上游步骤解析到字段，请手动填写');
          return;
        }
        patch({ keys: inputFields.map((f) => ({ field: f, cond: '=', stream: f, stream2: '' })) });
        showToast('已从上游步骤写入 ' + inputFields.length + ' 个字段');
      };
      const getValueFields = () => {
        if (!inputFields.length) {
          showToast('没从上游步骤解析到字段，请手动填写');
          return;
        }
        patch({ values: inputFields.map((f) => ({ field: f, stream: f })) });
        showToast('已从上游步骤写入 ' + inputFields.length + ' 个字段');
      };

      const cancel = () => (onCancel || onClose)();

      const ok = () => {
        const newName = String(draft.name || '').trim() || item.name;
        mutate(() => {
          if (newName !== item.name) {
            const old = item.name;
            setText(item.el, 'name', newName);
            renameRefs(model, old, newName);
          }
          writeUpdateDraft(item.el, draft);
        });
        onSelect(newName);
        onClose();
      };

      const row = (label, ...controls) =>
        h('div', { className: 'kettle-dlg-row' }, h('label', { className: 'kettle-dlg-lbl' }, label), h('div', { className: 'kettle-dlg-ctl' }, ...controls));

      const cellInput = (value, onChange) => h('input', { type: 'text', value: value || '', onChange: (e) => onChange(e.target.value) });

      return h(
        'div',
        {
          className: 'kettle-modal kettle-dlg',
          onKeyDown: (e) => {
            if (e.key === 'Escape') cancel();
          },
        },
        h(
          'div',
          { className: 'kettle-dlg-title' },
          h(
            'span',
            {
              className: 'kettle-dlg-ico',
              style: {
                color: categoryColor(item.type),
                borderColor: 'color-mix(in srgb, ' + categoryColor(item.type) + ' 55%, transparent)',
                background: 'color-mix(in srgb, ' + categoryColor(item.type) + ' 13%, #ffffff)',
              },
            },
            iconGlyph(item.type)
          ),
          h('b', null, typeLabel(item.type)),
          h('button', { className: 'kettle-dlg-x', title: '取消', onClick: cancel }, '✕')
        ),
        h(
          'div',
          { className: 'kettle-dlg-body' },
          row('步骤名称', h('input', { className: 'kettle-input', type: 'text', autoFocus: true, value: draft.name, onChange: (e) => patch({ name: e.target.value }) })),
          row(
            '数据库连接',
            h(
              'select',
              { className: 'kettle-input', value: draft.connection, onChange: (e) => patch({ connection: e.target.value }) },
              h('option', { value: '' }, '（未选择）'),
              connOpts.map((n) => h('option', { key: n, value: n }, n))
            ),
            h('button', { className: 'kettle-btn', onClick: () => showToast('连接详细配置不在此编辑，可在导出的 ktr 里改 connection 节点') }, '编辑...'),
            h('button', { className: 'kettle-btn', onClick: () => showToast('新建连接：一期先使用文件里已有的数据库连接') }, '新建...'),
            h('button', { className: 'kettle-btn', onClick: () => showToast('Wizard 暂未实现') }, 'Wizard...')
          ),
          row(
            '目标模式',
            h('input', { className: 'kettle-input', type: 'text', value: draft.schema, onChange: (e) => patch({ schema: e.target.value }) }),
            h('button', { className: 'kettle-btn', onClick: () => showToast('离线模式无法浏览数据库，请直接填写模式名') }, '浏览(B)...')
          ),
          row(
            '目标表',
            h('input', { className: 'kettle-input', type: 'text', value: draft.table, onChange: (e) => patch({ table: e.target.value }) }),
            h('button', { className: 'kettle-btn', onClick: () => showToast('离线模式无法浏览数据库，请直接填写表名') }, '浏览...')
          ),
          row('提交记录数量', h('input', { className: 'kettle-input kettle-input-sm', type: 'text', value: draft.commit, onChange: (e) => patch({ commit: e.target.value }) })),
          row(
            ' ',
            h(
              'label',
              { className: 'kettle-dlg-check' },
              h('input', { type: 'checkbox', checked: draft.batch, onChange: (e) => patch({ batch: e.target.checked }) }),
              h('span', null, '批量更新?')
            )
          ),
          row(
            ' ',
            h(
              'label',
              { className: 'kettle-dlg-check' },
              h('input', { type: 'checkbox', checked: draft.skip, onChange: (e) => patch({ skip: e.target.checked }) }),
              h('span', null, '跳过查询')
            )
          ),
          row(
            ' ',
            h(
              'label',
              { className: 'kettle-dlg-check' },
              h('input', { type: 'checkbox', checked: draft.ignore, onChange: (e) => patch({ ignore: e.target.checked }) }),
              h('span', null, '忽略查询失败?')
            ),
            h('span', { className: 'kettle-dlg-inline-lbl' }, '标志字段 (key found)'),
            h('input', { className: 'kettle-input', type: 'text', value: draft.flag, onChange: (e) => patch({ flag: e.target.value }) })
          ),
          h('div', { className: 'kettle-dlg-sec' }, h('span', null, '用来查询值的关键字:'), h('button', { className: 'kettle-btn', onClick: getKeyFields }, '获取字段')),
          h(
            'div',
            { className: 'kettle-dlg-tablewrap' },
            h(
              'table',
              { className: 'kettle-dlg-table' },
              h('thead', null, h('tr', null, ['#', '表字段', '比较符', '流里的字段1', '流里的字段2', ''].map((c, i) => h('th', { key: i }, c)))),
              h(
                'tbody',
                null,
                draft.keys.map((k, i) =>
                  h(
                    'tr',
                    { key: i },
                    h('td', { className: 'kettle-dlg-num' }, String(i + 1)),
                    h('td', null, cellInput(k.field, (v) => setKey(i, 'field', v))),
                    h(
                      'td',
                      null,
                      h(
                        'select',
                        { value: k.cond, onChange: (e) => setKey(i, 'cond', e.target.value) },
                        (KEY_CONDS.indexOf(k.cond) < 0 ? KEY_CONDS.concat([k.cond]) : KEY_CONDS).map((c) => h('option', { key: c, value: c }, c))
                      )
                    ),
                    h('td', null, cellInput(k.stream, (v) => setKey(i, 'stream', v))),
                    h('td', null, cellInput(k.stream2, (v) => setKey(i, 'stream2', v))),
                    h('td', { className: 'kettle-dlg-op' }, h('button', { className: 'kettle-row-del', title: '删除这一行', onClick: () => delKey(i) }, '✕'))
                  )
                )
              )
            )
          ),
          h('button', { className: 'kettle-btn kettle-props-add', onClick: addKey }, '＋ 添加关键字'),
          h('div', { className: 'kettle-dlg-sec' }, h('span', null, '更新字段:'), h('button', { className: 'kettle-btn', onClick: getValueFields }, '获取 更新字段')),
          h(
            'div',
            { className: 'kettle-dlg-tablewrap' },
            h(
              'table',
              { className: 'kettle-dlg-table' },
              h('thead', null, h('tr', null, ['#', '表字段', '流里的字段', ''].map((c, i) => h('th', { key: i }, c)))),
              h(
                'tbody',
                null,
                draft.values.map((v, i) =>
                  h(
                    'tr',
                    { key: i },
                    h('td', { className: 'kettle-dlg-num' }, String(i + 1)),
                    h('td', null, cellInput(v.field, (x) => setVal(i, 'field', x))),
                    h('td', null, cellInput(v.stream, (x) => setVal(i, 'stream', x))),
                    h('td', { className: 'kettle-dlg-op' }, h('button', { className: 'kettle-row-del', title: '删除这一行', onClick: () => delVal(i) }, '✕'))
                  )
                )
              )
            )
          ),
          h('button', { className: 'kettle-btn kettle-props-add', onClick: addVal }, '＋ 添加更新字段'),
          help ? h('div', { className: 'kettle-dlg-help' }, '用上面的关键字在目标表里找到对应记录，再用「更新字段」把流里的字段写回表中。比较符 BETWEEN 需要填两个流里的字段。') : null,
          sqlText ? h('div', { className: 'kettle-dlg-sql' }, h('textarea', { className: 'kettle-code', rows: 4, readOnly: true, value: sqlText })) : null
        ),
        h(
          'div',
          { className: 'kettle-dlg-foot' },
          h('button', { className: 'kettle-btn', onClick: () => setHelp((v) => !v) }, '? Help'),
          h(
            'div',
            { className: 'kettle-dlg-foot-right' },
            h('button', { className: 'kettle-btn kettle-btn-primary', onClick: ok }, '确定(O)'),
            h('button', { className: 'kettle-btn', onClick: cancel }, '取消(C)'),
            h('button', { className: 'kettle-btn', onClick: () => setSqlText((s) => (s ? '' : updateSqlPreview(draft))) }, 'SQL')
          )
        )
      );
    }


    // --------------------------------------------------- kettleweb 风格对话框公共件

    function ensureChild(el, tag) {
      let e = childEl(el, tag);
      if (!e) {
        e = el.ownerDocument.createElement(tag);
        const gui = childEl(el, 'GUI');
        if (gui) el.insertBefore(e, gui);
        else el.appendChild(e);
      }
      return e;
    }

    function setStepText(el, tag, value) {
      ensureChild(el, tag).textContent = value === undefined || value === null ? '' : String(value);
    }

    function flagOf(el, tag) {
      return getText(el, tag, '').trim().toUpperCase() === 'Y';
    }

    function ensureLookup(el) {
      return ensureChild(el, 'lookup');
    }

    function readRows(el, container, itemTag, keys) {
      const out = [];
      const list = childEl(el, container);
      if (!list) return out;
      for (const c of Array.from(list.children)) {
        if (c.localName !== itemTag) continue;
        const row = {};
        for (const k of keys) row[k] = getText(c, k, '');
        out.push(row);
      }
      return out;
    }

    function writeRows(el, container, itemTag, keys, rows, newDefaults) {
      const doc = el.ownerDocument;
      const list = ensureChild(el, container);
      for (const c of Array.from(list.children)) list.removeChild(c);
      for (const r of rows) {
        const it = doc.createElement(itemTag);
        for (const k of keys) {
          const n = doc.createElement(k);
          let v = r[k];
          if (v === undefined || v === null) v = newDefaults && newDefaults[k] !== undefined ? newDefaults[k] : '';
          n.textContent = String(v);
          it.appendChild(n);
        }
        list.appendChild(it);
      }
    }

    function readLookup(el) {
      const lk = childEl(el, 'lookup');
      const keys = [];
      const values = [];
      if (lk) {
        for (const c of Array.from(lk.children)) {
          if (c.localName === 'key') keys.push({ name: getText(c, 'name', ''), field: getText(c, 'field', ''), condition: getText(c, 'condition', '='), name2: getText(c, 'name2', '') });
          else if (c.localName === 'value') values.push({ name: getText(c, 'name', ''), rename: getText(c, 'rename', ''), update: getText(c, 'update', 'Y').trim().toUpperCase() !== 'N' });
        }
      }
      return { schema: lk ? getText(lk, 'schema', '') : '', table: lk ? getText(lk, 'table', '') : '', keys, values };
    }

    function writeLookup(el, lk) {
      const doc = el.ownerDocument;
      const node = ensureLookup(el);
      for (const c of Array.from(node.children)) node.removeChild(c);
      const add = (parent, tag, text) => {
        const n = doc.createElement(tag);
        n.textContent = text === undefined || text === null ? '' : String(text);
        parent.appendChild(n);
        return n;
      };
      add(node, 'schema', lk.schema || '');
      add(node, 'table', lk.table || '');
      for (const k of lk.keys) {
        const kn = add(node, 'key', '');
        add(kn, 'name', k.name || '');
        add(kn, 'field', k.field || '');
        add(kn, 'condition', k.condition || '=');
        add(kn, 'name2', k.name2 || '');
      }
      for (const v of lk.values) {
        const vn = add(node, 'value', '');
        add(vn, 'name', v.name || '');
        add(vn, 'rename', v.rename || '');
        add(vn, 'update', v.update === false || v.update === 'N' ? 'N' : 'Y');
      }
    }

    function applyStepDraft(model, item, draft, mutate, writer) {
      const newName = String(draft.name || '').trim() || item.name;
      mutate(() => {
        if (newName !== item.name) {
          const old = item.name;
          setStepText(item.el, 'name', newName);
          renameRefs(model, old, newName);
        }
        writer(item.el, draft);
      });
      return newName;
    }

    function StepDialogShell({ item, children, onClose, onCancel, ok, note }) {
      const cancel = onCancel || onClose;
      return h(
        'div',
        {
          className: 'kettle-modal kettle-dlg',
          onKeyDown: (e) => {
            if (e.key === 'Escape') cancel();
          },
        },
        h(
          'div',
          { className: 'kettle-dlg-title' },
          h(
            'span',
            {
              className: 'kettle-dlg-ico',
              style: {
                color: categoryColor(item.type),
                borderColor: 'color-mix(in srgb, ' + categoryColor(item.type) + ' 55%, transparent)',
                background: 'color-mix(in srgb, ' + categoryColor(item.type) + ' 13%, #ffffff)',
              },
            },
            iconGlyph(item.type)
          ),
          h('b', null, typeLabel(item.type)),
          h('span', { className: 'kettle-muted', style: { marginLeft: 6 } }, item.name),
          h('button', { className: 'kettle-dlg-x', title: '取消', onClick: cancel }, '✕')
        ),
        h('div', { className: 'kettle-dlg-body' }, children),
        h(
          'div',
          { className: 'kettle-dlg-foot' },
          note ? h('span', { className: 'kettle-muted' }, note) : null,
          h(
            'div',
            { className: 'kettle-dlg-foot-right' },
            h('button', { className: 'kettle-btn', onClick: cancel }, '取消(C)'),
            h('button', { className: 'kettle-btn kettle-btn-primary', onClick: ok }, '确定(O)')
          )
        )
      );
    }

    function DlgRow({ label, children }) {
      return h('div', { className: 'kettle-dlg-row' }, h('label', { className: 'kettle-dlg-lbl' }, label), h('div', { className: 'kettle-dlg-ctl' }, children));
    }

    function DlgInput({ value, onChange, small, placeholder, autoFocus, list }) {
      return h('input', {
        className: 'kettle-input' + (small ? ' kettle-input-sm' : ''),
        type: 'text',
        autoFocus: !!autoFocus,
        placeholder,
        list,
        value: value === undefined || value === null ? '' : String(value),
        onChange: (e) => onChange(e.target.value),
      });
    }

    function DlgCheck({ checked, onChange, label }) {
      return h('label', { className: 'kettle-dlg-check' }, h('input', { type: 'checkbox', checked: !!checked, onChange: (e) => onChange(e.target.checked) }), h('span', null, label));
    }

    function DlgSelect({ value, onChange, options, allowEmpty, emptyLabel, className }) {
      const cur = value === undefined || value === null ? '' : String(value);
      const opts = options.slice();
      if (cur && opts.indexOf(cur) < 0) opts.unshift(cur);
      return h(
        'select',
        { className: className || 'kettle-input', value: cur, onChange: (e) => onChange(e.target.value) },
        allowEmpty ? h('option', { value: '' }, emptyLabel || '（未选择）') : null,
        opts.map((o) => h('option', { key: o, value: o }, o))
      );
    }

    function DlgCombo({ id, value, onChange, options, placeholder }) {
      return h(
        React.Fragment,
        null,
        h('input', { className: 'kettle-input', type: 'text', list: id, placeholder, value: value === undefined || value === null ? '' : String(value), onChange: (e) => onChange(e.target.value) }),
        h('datalist', { id }, (options || []).map((o) => h('option', { key: o, value: o })))
      );
    }

    function DlgConn({ model, value, onChange, showToast }) {
      const conns = (model.connections || []).map((c) => c.name);
      const opts = conns.slice();
      if (value && opts.indexOf(value) < 0) opts.unshift(value);
      return h(
        React.Fragment,
        null,
        h(
          'select',
          { className: 'kettle-input', value: value || '', onChange: (e) => onChange(e.target.value) },
          h('option', { value: '' }, '（未选择）'),
          opts.map((n) => h('option', { key: n, value: n }, n))
        ),
        h('button', { className: 'kettle-btn', onClick: () => showToast('连接详细配置不在此编辑，可在导出的 ktr 里改 connection 节点') }, '编辑...'),
        h('button', { className: 'kettle-btn', onClick: () => showToast('新建连接：一期先使用文件里已有的数据库连接') }, '新建...'),
        h('button', { className: 'kettle-btn', onClick: () => showToast('Wizard 暂未实现') }, 'Wizard...')
      );
    }

    function DlgSection({ title, extra, children }) {
      return h(
        'div',
        null,
        h('div', { className: 'kettle-dlg-sec' }, h('span', null, title), extra || null),
        children
      );
    }

    function DlgTable({ cols, children }) {
      return h(
        'div',
        { className: 'kettle-dlg-tablewrap' },
        h('table', { className: 'kettle-dlg-table' }, h('thead', null, h('tr', null, cols.map((c, i) => h('th', { key: i }, c)))), h('tbody', null, children))
      );
    }

    function DlgCellInput({ value, onChange, style }) {
      return h('td', null, h('input', { type: 'text', value: value === undefined || value === null ? '' : String(value), style, onChange: (e) => onChange(e.target.value) }));
    }

    function DlgCellSelect({ value, onChange, options }) {
      const cur = value === undefined || value === null ? '' : String(value);
      const opts = options.slice();
      if (cur && opts.indexOf(cur) < 0) opts.unshift(cur);
      return h(
        'td',
        null,
        h(
          'select',
          { value: cur, onChange: (e) => onChange(e.target.value) },
          opts.map((o) => h('option', { key: o, value: o }, o))
        )
      );
    }

    function DlgDelCell({ onClick }) {
      return h('td', { className: 'kettle-dlg-op' }, h('button', { className: 'kettle-row-del', title: '删除这一行', onClick }, '✕'));
    }

    function DlgNumCell({ text }) {
      return h('td', { className: 'kettle-dlg-num' }, String(text));
    }

    const FIELD_TYPES = ['String', 'Integer', 'Number', 'BigNumber', 'Date', 'Boolean', 'Binary', 'Timestamp', 'Internet Address'];
    const TRIM_TYPES = ['none', 'left', 'right', 'both'];

    function incomingNames(model, item) {
      return incomingFields(model, item);
    }

    // ----------------------------------------------------------- 表输入

    function readTableInputDraft(el) {
      return {
        name: getText(el, 'name', ''),
        description: getText(el, 'description', ''),
        connection: getText(el, 'connection', ''),
        sql: getText(el, 'sql', ''),
        limit: getText(el, 'limit', '0'),
        lookup: getText(el, 'lookup', ''),
        executeEach: flagOf(el, 'execute_each_row'),
        vars: flagOf(el, 'variables_active'),
        lazy: flagOf(el, 'lazy_conversion_active'),
      };
    }

    function writeTableInputDraft(el, d) {
      setStepText(el, 'name', String(d.name || '').trim() || getText(el, 'name', '表输入'));
      setStepText(el, 'description', d.description || '');
      setStepText(el, 'connection', d.connection || '');
      setStepText(el, 'sql', d.sql || '');
      setStepText(el, 'limit', d.limit || '0');
      setStepText(el, 'lookup', d.lookup || '');
      setStepText(el, 'execute_each_row', d.executeEach ? 'Y' : 'N');
      setStepText(el, 'variables_active', d.vars ? 'Y' : 'N');
      setStepText(el, 'lazy_conversion_active', d.lazy ? 'Y' : 'N');
    }

    function TableInputStepDialog({ model, item, mutate, onSelect, onClose, onCancel, showToast }) {
      const [draft, setDraft] = useState(() => readTableInputDraft(item.el));
      const patch = (p) => setDraft((d) => Object.assign({}, d, p));
      const ok = () => {
        const nm = applyStepDraft(model, item, draft, mutate, writeTableInputDraft);
        onSelect(nm);
        onClose();
      };
      return h(
        StepDialogShell,
        { item, onClose, onCancel, ok, note: 'SQL 与 kettleweb 读取同一套 ktr 字段，离线模式不连库' },
        h(DlgRow, { label: '步骤名称' }, h(DlgInput, { value: draft.name, autoFocus: true, onChange: (v) => patch({ name: v }) })),
        h(DlgRow, { label: '描述' }, h(DlgInput, { value: draft.description, onChange: (v) => patch({ description: v }) })),
        h(DlgRow, { label: '数据库连接' }, h(DlgConn, { model, value: draft.connection, onChange: (v) => patch({ connection: v }), showToast })),
        h(
          DlgRow,
          { label: 'SQL' },
          h('textarea', {
            className: 'kettle-input',
            style: { flex: 1, minWidth: 0, minHeight: 130, fontFamily: 'ui-monospace, Consolas, monospace', resize: 'vertical' },
            value: draft.sql,
            onChange: (e) => patch({ sql: e.target.value }),
          }),
          h('button', { className: 'kettle-btn', onClick: () => showToast('离线模式不连接数据库，请直接填写 SQL') }, '获取SQL查询语句...')
        ),
        h(DlgRow, { label: ' ' }, h(DlgCheck, { checked: draft.lazy, onChange: (v) => patch({ lazy: v }), label: '允许简易转换' })),
        h(DlgRow, { label: ' ' }, h(DlgCheck, { checked: draft.vars, onChange: (v) => patch({ vars: v }), label: '替换变量' })),
        h(DlgRow, { label: ' ' }, h(DlgCheck, { checked: draft.executeEach, onChange: (v) => patch({ executeEach: v }), label: '执行每一行' })),
        h(DlgRow, { label: '从步骤插入数据' }, h(DlgInput, { value: draft.lookup, placeholder: '（可选）先执行的步骤名', onChange: (v) => patch({ lookup: v }) })),
        h(DlgRow, { label: '记录数量限制' }, h(DlgInput, { value: draft.limit, small: true, onChange: (v) => patch({ limit: v }) }))
      );
    }

    // ----------------------------------------------------------- 表输出

    function readTableOutputDraft(el) {
      return {
        name: getText(el, 'name', ''),
        description: getText(el, 'description', ''),
        connection: getText(el, 'connection', ''),
        schema: getText(el, 'schema', ''),
        table: getText(el, 'table', ''),
        commit: getText(el, 'commit', '1000'),
        truncate: flagOf(el, 'truncate'),
        ignoreErrors: flagOf(el, 'ignore_errors'),
        batch: flagOf(el, 'use_batch'),
        specify: flagOf(el, 'specify_fields'),
        fields: readRows(el, 'fields', 'field', ['column_name', 'stream_name']),
      };
    }

    function writeTableOutputDraft(el, d) {
      setStepText(el, 'name', String(d.name || '').trim() || getText(el, 'name', '表输出'));
      setStepText(el, 'description', d.description || '');
      setStepText(el, 'connection', d.connection || '');
      setStepText(el, 'schema', d.schema || '');
      setStepText(el, 'table', d.table || '');
      setStepText(el, 'commit', d.commit || '1000');
      setStepText(el, 'truncate', d.truncate ? 'Y' : 'N');
      setStepText(el, 'ignore_errors', d.ignoreErrors ? 'Y' : 'N');
      setStepText(el, 'use_batch', d.batch ? 'Y' : 'N');
      setStepText(el, 'specify_fields', d.specify ? 'Y' : 'N');
      writeRows(el, 'fields', 'field', ['column_name', 'stream_name'], d.fields);
    }

    function TableOutputStepDialog({ model, item, mutate, onSelect, onClose, onCancel, showToast }) {
      const [draft, setDraft] = useState(() => readTableOutputDraft(item.el));
      const patch = (p) => setDraft((d) => Object.assign({}, d, p));
      const setField = (i, f, v) => setDraft((d) => Object.assign({}, d, { fields: d.fields.map((r, j) => (j === i ? Object.assign({}, r, { [f]: v }) : r)) }));
      const addField = () => setDraft((d) => Object.assign({}, d, { fields: d.fields.concat([{ column_name: '', stream_name: '' }]) }));
      const delField = (i) => setDraft((d) => Object.assign({}, d, { fields: d.fields.filter((r, j) => j !== i) }));
      const autoFields = () => {
        const names = incomingNames(model, item);
        if (!names.length) return showToast('没从上游步骤解析到字段，请手动填写');
        patch({ specify: true, fields: names.map((n) => ({ column_name: n, stream_name: n })) });
        showToast('已从上游步骤写入 ' + names.length + ' 个字段');
      };
      const ok = () => {
        const nm = applyStepDraft(model, item, draft, mutate, writeTableOutputDraft);
        onSelect(nm);
        onClose();
      };
      return h(
        StepDialogShell,
        { item, onClose, onCancel, ok },
        h(DlgRow, { label: '步骤名称' }, h(DlgInput, { value: draft.name, autoFocus: true, onChange: (v) => patch({ name: v }) })),
        h(DlgRow, { label: '描述' }, h(DlgInput, { value: draft.description, onChange: (v) => patch({ description: v }) })),
        h(DlgRow, { label: '数据库连接' }, h(DlgConn, { model, value: draft.connection, onChange: (v) => patch({ connection: v }), showToast })),
        h(DlgRow, { label: '目标模式' }, h(DlgInput, { value: draft.schema, placeholder: '（可选）', onChange: (v) => patch({ schema: v }) })),
        h(DlgRow, { label: '目标表' }, h(DlgInput, { value: draft.table, onChange: (v) => patch({ table: v }) })),
        h(DlgRow, { label: '提交记录数量' }, h(DlgInput, { value: draft.commit, small: true, onChange: (v) => patch({ commit: v }) })),
        h(DlgRow, { label: ' ' }, h(DlgCheck, { checked: draft.truncate, onChange: (v) => patch({ truncate: v }), label: '清空表' }), h(DlgCheck, { checked: draft.ignoreErrors, onChange: (v) => patch({ ignoreErrors: v }), label: '忽略插入错误' }), h(DlgCheck, { checked: draft.batch, onChange: (v) => patch({ batch: v }), label: '使用批量插入' }), h(DlgCheck, { checked: draft.specify, onChange: (v) => patch({ specify: v }), label: '指定数据库字段' })),
        draft.specify
          ? h(
              DlgSection,
              { title: '数据库字段（' + draft.fields.length + ' 行）', extra: h('span', null, h('button', { className: 'kettle-btn', onClick: autoFields }, '获取字段'), ' ', h('button', { className: 'kettle-btn', onClick: addField }, '＋ 添加一行')) },
              h(
                DlgTable,
                { cols: ['#', '表字段', '流字段', ''] },
                draft.fields.map((r, i) =>
                  h(
                    'tr',
                    { key: i },
                    h(DlgNumCell, { text: i + 1 }),
                    h(DlgCellInput, { value: r.column_name, onChange: (v) => setField(i, 'column_name', v) }),
                    h(DlgCellInput, { value: r.stream_name, onChange: (v) => setField(i, 'stream_name', v) }),
                    h(DlgDelCell, { onClick: () => delField(i) })
                  )
                )
              )
            )
          : null
      );
    }

    // ----------------------------------------------------------- 插入/更新

    function readInsertUpdateDraft(el) {
      const lk = readLookup(el);
      return {
        name: getText(el, 'name', ''),
        description: getText(el, 'description', ''),
        connection: getText(el, 'connection', ''),
        commit: getText(el, 'commit', '1000'),
        bypass: flagOf(el, 'update_bypassed'),
        schema: lk.schema,
        table: lk.table,
        keys: lk.keys,
        values: lk.values,
      };
    }

    function writeInsertUpdateDraft(el, d) {
      setStepText(el, 'name', String(d.name || '').trim() || getText(el, 'name', '插入/更新'));
      setStepText(el, 'description', d.description || '');
      setStepText(el, 'connection', d.connection || '');
      setStepText(el, 'commit', d.commit || '1000');
      setStepText(el, 'update_bypassed', d.bypass ? 'Y' : 'N');
      writeLookup(el, { schema: d.schema, table: d.table, keys: d.keys, values: d.values });
    }

    function InsertUpdateStepDialog({ model, item, mutate, onSelect, onClose, onCancel, showToast }) {
      const [draft, setDraft] = useState(() => readInsertUpdateDraft(item.el));
      const patch = (p) => setDraft((d) => Object.assign({}, d, p));
      const setKey = (i, f, v) => setDraft((d) => Object.assign({}, d, { keys: d.keys.map((r, j) => (j === i ? Object.assign({}, r, { [f]: v }) : r)) }));
      const setVal = (i, f, v) => setDraft((d) => Object.assign({}, d, { values: d.values.map((r, j) => (j === i ? Object.assign({}, r, { [f]: v }) : r)) }));
      const addKey = () => setDraft((d) => Object.assign({}, d, { keys: d.keys.concat([{ name: '', field: '', condition: '=', name2: '' }]) }));
      const addVal = () => setDraft((d) => Object.assign({}, d, { values: d.values.concat([{ name: '', rename: '', update: true }]) }));
      const delKey = (i) => setDraft((d) => Object.assign({}, d, { keys: d.keys.filter((r, j) => j !== i) }));
      const delVal = (i) => setDraft((d) => Object.assign({}, d, { values: d.values.filter((r, j) => j !== i) }));
      const names = incomingNames(model, item);
      const fillKeys = () => {
        if (!names.length) return showToast('没从上游步骤解析到字段，请手动填写');
        patch({ keys: names.map((n) => ({ name: n, field: n, condition: '=', name2: '' })) });
        showToast('已从上游步骤写入 ' + names.length + ' 个关键字');
      };
      const fillVals = () => {
        if (!names.length) return showToast('没从上游步骤解析到字段，请手动填写');
        patch({ values: names.map((n) => ({ name: n, rename: n, update: true })) });
        showToast('已从上游步骤写入 ' + names.length + ' 个更新字段');
      };
      const ok = () => {
        const nm = applyStepDraft(model, item, draft, mutate, writeInsertUpdateDraft);
        onSelect(nm);
        onClose();
      };
      return h(
        StepDialogShell,
        { item, onClose, onCancel, ok, note: '关键字：流字段对应输入流，表字段对应数据库列' },
        h(DlgRow, { label: '步骤名称' }, h(DlgInput, { value: draft.name, autoFocus: true, onChange: (v) => patch({ name: v }) })),
        h(DlgRow, { label: '描述' }, h(DlgInput, { value: draft.description, onChange: (v) => patch({ description: v }) })),
        h(DlgRow, { label: '数据库连接' }, h(DlgConn, { model, value: draft.connection, onChange: (v) => patch({ connection: v }), showToast })),
        h(DlgRow, { label: '提交记录数量' }, h(DlgInput, { value: draft.commit, small: true, onChange: (v) => patch({ commit: v }) })),
        h(DlgRow, { label: ' ' }, h(DlgCheck, { checked: draft.bypass, onChange: (v) => patch({ bypass: v }), label: '不执行更新' })),
        h(DlgRow, { label: '目标模式' }, h(DlgInput, { value: draft.schema, onChange: (v) => patch({ schema: v }) })),
        h(DlgRow, { label: '目标表' }, h(DlgInput, { value: draft.table, onChange: (v) => patch({ table: v }) })),
        h(
          DlgSection,
          { title: '关键字（' + draft.keys.length + ' 行）', extra: h('span', null, h('button', { className: 'kettle-btn', onClick: fillKeys }, '获取关键字'), ' ', h('button', { className: 'kettle-btn', onClick: addKey }, '＋ 添加一行')) },
          h(
            DlgTable,
            { cols: ['#', '流字段', '表字段', '比较符', '流字段2', ''] },
            draft.keys.map((r, i) =>
              h(
                'tr',
                { key: i },
                h(DlgNumCell, { text: i + 1 }),
                h(DlgCellInput, { value: r.name, onChange: (v) => setKey(i, 'name', v) }),
                h(DlgCellInput, { value: r.field, onChange: (v) => setKey(i, 'field', v) }),
                h(DlgCellSelect, { value: r.condition || '=', options: ['=', '<>', '>', '>=', '<', '<='], onChange: (v) => setKey(i, 'condition', v) }),
                h(DlgCellInput, { value: r.name2, onChange: (v) => setKey(i, 'name2', v) }),
                h(DlgDelCell, { onClick: () => delKey(i) })
              )
            )
          )
        ),
        h(
          DlgSection,
          { title: '更新字段（' + draft.values.length + ' 行）', extra: h('span', null, h('button', { className: 'kettle-btn', onClick: fillVals }, '获取更新字段'), ' ', h('button', { className: 'kettle-btn', onClick: addVal }, '＋ 添加一行')) },
          h(
            DlgTable,
            { cols: ['#', '表字段', '流字段', '更新', ''] },
            draft.values.map((r, i) =>
              h(
                'tr',
                { key: i },
                h(DlgNumCell, { text: i + 1 }),
                h(DlgCellInput, { value: r.name, onChange: (v) => setVal(i, 'name', v) }),
                h(DlgCellInput, { value: r.rename, onChange: (v) => setVal(i, 'rename', v) }),
                h('td', { style: { textAlign: 'center' } }, h('input', { type: 'checkbox', checked: r.update !== false, onChange: (e) => setVal(i, 'update', e.target.checked) })),
                h(DlgDelCell, { onClick: () => delVal(i) })
              )
            )
          )
        )
      );
    }

    // ----------------------------------------------------------- 增加常量

    const CONST_KEYS = ['name', 'type', 'format', 'currency', 'decimal', 'group', 'nullif', 'length', 'precision', 'set_empty_string'];

    function readConstantDraft(el) {
      return {
        name: getText(el, 'name', ''),
        description: getText(el, 'description', ''),
        fields: readRows(el, 'fields', 'field', CONST_KEYS),
      };
    }

    function writeConstantDraft(el, d) {
      setStepText(el, 'name', String(d.name || '').trim() || getText(el, 'name', '增加常量'));
      setStepText(el, 'description', d.description || '');
      writeRows(el, 'fields', 'field', CONST_KEYS, d.fields, { type: 'String', length: '-1', precision: '-1' });
    }

    function ConstantStepDialog({ model, item, mutate, onSelect, onClose, onCancel }) {
      const [draft, setDraft] = useState(() => readConstantDraft(item.el));
      const patch = (p) => setDraft((d) => Object.assign({}, d, p));
      const setRow = (i, f, v) => setDraft((d) => Object.assign({}, d, { fields: d.fields.map((r, j) => (j === i ? Object.assign({}, r, { [f]: v }) : r)) }));
      const addRow = () => setDraft((d) => Object.assign({}, d, { fields: d.fields.concat([{ name: '常量', type: 'String', format: '', nullif: '', length: '-1', precision: '-1' }]) }));
      const delRow = (i) => setDraft((d) => Object.assign({}, d, { fields: d.fields.filter((r, j) => j !== i) }));
      const ok = () => {
        const nm = applyStepDraft(model, item, draft, mutate, writeConstantDraft);
        onSelect(nm);
        onClose();
      };
      return h(
        StepDialogShell,
        { item, onClose, onCancel, ok, note: '「值」列写入 ktr 的 nullif 标签（Kettle 9.0 常量值就存在这里）' },
        h(DlgRow, { label: '步骤名称' }, h(DlgInput, { value: draft.name, autoFocus: true, onChange: (v) => patch({ name: v }) })),
        h(DlgRow, { label: '描述' }, h(DlgInput, { value: draft.description, onChange: (v) => patch({ description: v }) })),
        h(
          DlgSection,
          { title: '字段（' + draft.fields.length + ' 行）', extra: h('button', { className: 'kettle-btn', onClick: addRow }, '＋ 添加一行') },
          h(
            DlgTable,
            { cols: ['#', '名称', '类型', '格式', '长度', '精度', '值', ''] },
            draft.fields.map((r, i) =>
              h(
                'tr',
                { key: i },
                h(DlgNumCell, { text: i + 1 }),
                h(DlgCellInput, { value: r.name, onChange: (v) => setRow(i, 'name', v) }),
                h(DlgCellSelect, { value: r.type || 'String', options: FIELD_TYPES, onChange: (v) => setRow(i, 'type', v) }),
                h(DlgCellInput, { value: r.format, onChange: (v) => setRow(i, 'format', v) }),
                h(DlgCellInput, { value: r.length, onChange: (v) => setRow(i, 'length', v), style: { width: 56 } }),
                h(DlgCellInput, { value: r.precision, onChange: (v) => setRow(i, 'precision', v), style: { width: 56 } }),
                h(DlgCellInput, { value: r.nullif, onChange: (v) => setRow(i, 'nullif', v) }),
                h(DlgDelCell, { onClick: () => delRow(i) })
              )
            )
          )
        )
      );
    }

    // ----------------------------------------------------------- 获取系统信息

    const SYSTEM_INFO_TYPES = [
      '',
      'system date (variable)',
      'system date (fixed)',
      'start date range',
      'end date range',
      'yesterday start',
      'yesterday end',
      'today start',
      'today end',
      'tomorrow start',
      'tomorrow end',
      'last month start',
      'last month end',
      'this month start',
      'this month end',
      'next month start',
      'next month end',
      'copy of step',
      'transformation name',
      'transformation file name',
      'User modified',
      'Date modified',
      'batch ID',
      'Hostname',
      'IP address',
      'command line argument 1',
      'kettle version',
      'kettle build version',
      'kettle build date',
      'Current PID',
      'available processors',
    ];

    function readSystemInfoDraft(el) {
      return {
        name: getText(el, 'name', ''),
        description: getText(el, 'description', ''),
        fields: readRows(el, 'fields', 'field', ['name', 'type']),
      };
    }

    function writeSystemInfoDraft(el, d) {
      setStepText(el, 'name', String(d.name || '').trim() || getText(el, 'name', '获取系统信息'));
      setStepText(el, 'description', d.description || '');
      writeRows(el, 'fields', 'field', ['name', 'type'], d.fields, { type: '' });
    }

    function SystemInfoStepDialog({ model, item, mutate, onSelect, onClose, onCancel }) {
      const [draft, setDraft] = useState(() => readSystemInfoDraft(item.el));
      const patch = (p) => setDraft((d) => Object.assign({}, d, p));
      const setRow = (i, f, v) => setDraft((d) => Object.assign({}, d, { fields: d.fields.map((r, j) => (j === i ? Object.assign({}, r, { [f]: v }) : r)) }));
      const addRow = () => setDraft((d) => Object.assign({}, d, { fields: d.fields.concat([{ name: '', type: 'system date (variable)' }]) }));
      const delRow = (i) => setDraft((d) => Object.assign({}, d, { fields: d.fields.filter((r, j) => j !== i) }));
      const ok = () => {
        const nm = applyStepDraft(model, item, draft, mutate, writeSystemInfoDraft);
        onSelect(nm);
        onClose();
      };
      return h(
        StepDialogShell,
        { item, onClose, onCancel, ok },
        h(DlgRow, { label: '步骤名称' }, h(DlgInput, { value: draft.name, autoFocus: true, onChange: (v) => patch({ name: v }) })),
        h(DlgRow, { label: '描述' }, h(DlgInput, { value: draft.description, onChange: (v) => patch({ description: v }) })),
        h(
          DlgSection,
          { title: '字段（' + draft.fields.length + ' 行）', extra: h('button', { className: 'kettle-btn', onClick: addRow }, '＋ 添加一行') },
          h(
            DlgTable,
            { cols: ['#', '名称', '类型', ''] },
            draft.fields.map((r, i) =>
              h(
                'tr',
                { key: i },
                h(DlgNumCell, { text: i + 1 }),
                h(DlgCellInput, { value: r.name, onChange: (v) => setRow(i, 'name', v) }),
                h(DlgCellSelect, { value: r.type, options: SYSTEM_INFO_TYPES, onChange: (v) => setRow(i, 'type', v) }),
                h(DlgDelCell, { onClick: () => delRow(i) })
              )
            )
          )
        )
      );
    }

    // ----------------------------------------------------------- 获取 XML 数据

    const XML_FIELD_KEYS = ['name', 'xpath', 'element_type', 'result_type', 'type', 'format', 'currency', 'decimal', 'group', 'length', 'precision', 'trim_type', 'repeat'];

    function readXmlInputDraft(el) {
      const file = childEl(el, 'file');
      return {
        name: getText(el, 'name', ''),
        description: getText(el, 'description', ''),
        fileName: file ? getText(file, 'name', '') : '',
        fileMask: file ? getText(file, 'filemask', '') : '',
        excludeMask: file ? getText(file, 'exclude_filemask', '') : '',
        includeSub: file ? flagOf(file, 'include_subfolders') : false,
        fileRequired: file ? flagOf(file, 'file_required') : false,
        loopxpath: getText(el, 'loopxpath', ''),
        encoding: getText(el, 'encoding', 'UTF-8'),
        limit: getText(el, 'limit', '0'),
        namespace: flagOf(el, 'namespaceaware'),
        ignoreComments: flagOf(el, 'ignorecomments'),
        prunePath: flagOf(el, 'prunePath'),
        fields: readRows(el, 'fields', 'field', XML_FIELD_KEYS),
      };
    }

    function writeXmlInputDraft(el, d) {
      setStepText(el, 'name', String(d.name || '').trim() || getText(el, 'name', '获取XML数据'));
      setStepText(el, 'description', d.description || '');
      const file = ensureChild(el, 'file');
      setStepText(file, 'name', d.fileName || '');
      setStepText(file, 'filemask', d.fileMask || '');
      setStepText(file, 'exclude_filemask', d.excludeMask || '');
      setStepText(file, 'include_subfolders', d.includeSub ? 'Y' : 'N');
      setStepText(file, 'file_required', d.fileRequired ? 'Y' : 'N');
      setStepText(el, 'loopxpath', d.loopxpath || '');
      setStepText(el, 'encoding', d.encoding || 'UTF-8');
      setStepText(el, 'limit', d.limit || '0');
      setStepText(el, 'namespaceaware', d.namespace ? 'Y' : 'N');
      setStepText(el, 'ignorecomments', d.ignoreComments ? 'Y' : 'N');
      setStepText(el, 'prunePath', d.prunePath ? 'Y' : 'N');
      writeRows(el, 'fields', 'field', XML_FIELD_KEYS, d.fields, { element_type: 'node', result_type: 'valueof', type: 'String', length: '-1', precision: '-1', trim_type: 'none', repeat: 'Y' });
    }

    function XmlInputStepDialog({ model, item, mutate, onSelect, onClose, onCancel }) {
      const [draft, setDraft] = useState(() => readXmlInputDraft(item.el));
      const patch = (p) => setDraft((d) => Object.assign({}, d, p));
      const setRow = (i, f, v) => setDraft((d) => Object.assign({}, d, { fields: d.fields.map((r, j) => (j === i ? Object.assign({}, r, { [f]: v }) : r)) }));
      const addRow = () => setDraft((d) => Object.assign({}, d, { fields: d.fields.concat([{ name: '', xpath: '', element_type: 'node', result_type: 'valueof', type: 'String', format: '', length: '-1', precision: '-1', trim_type: 'none', repeat: 'Y' }]) }));
      const delRow = (i) => setDraft((d) => Object.assign({}, d, { fields: d.fields.filter((r, j) => j !== i) }));
      const ok = () => {
        const nm = applyStepDraft(model, item, draft, mutate, writeXmlInputDraft);
        onSelect(nm);
        onClose();
      };
      return h(
        StepDialogShell,
        { item, onClose, onCancel, ok, note: '文件、循环 XPath 与字段 XPath 均写回 ktr 标准标签' },
        h(DlgRow, { label: '步骤名称' }, h(DlgInput, { value: draft.name, autoFocus: true, onChange: (v) => patch({ name: v }) })),
        h(DlgRow, { label: '描述' }, h(DlgInput, { value: draft.description, onChange: (v) => patch({ description: v }) })),
        h(DlgSection, { title: '文件' }, null),
        h(DlgRow, { label: '文件/目录' }, h(DlgInput, { value: draft.fileName, onChange: (v) => patch({ fileName: v }) })),
        h(DlgRow, { label: '正则表达式' }, h(DlgInput, { value: draft.fileMask, onChange: (v) => patch({ fileMask: v }) })),
        h(DlgRow, { label: '排除正则' }, h(DlgInput, { value: draft.excludeMask, onChange: (v) => patch({ excludeMask: v }) })),
        h(DlgRow, { label: ' ' }, h(DlgCheck, { checked: draft.includeSub, onChange: (v) => patch({ includeSub: v }), label: '包含子目录' }), h(DlgCheck, { checked: draft.fileRequired, onChange: (v) => patch({ fileRequired: v }), label: '文件必需' }), h(DlgCheck, { checked: draft.namespace, onChange: (v) => patch({ namespace: v }), label: '命名空间感知' }), h(DlgCheck, { checked: draft.ignoreComments, onChange: (v) => patch({ ignoreComments: v }), label: '忽略注释' })),
        h(DlgSection, { title: '内容' }, null),
        h(DlgRow, { label: '循环 XPath' }, h(DlgInput, { value: draft.loopxpath, onChange: (v) => patch({ loopxpath: v }) })),
        h(DlgRow, { label: '编码' }, h(DlgInput, { value: draft.encoding, small: true, onChange: (v) => patch({ encoding: v }) })),
        h(DlgRow, { label: '限制' }, h(DlgInput, { value: draft.limit, small: true, onChange: (v) => patch({ limit: v }) })),
        h(
          DlgSection,
          { title: '字段（' + draft.fields.length + ' 行）', extra: h('button', { className: 'kettle-btn', onClick: addRow }, '＋ 添加一行') },
          h(
            DlgTable,
            { cols: ['#', '名称', 'XPath', '元素类型', '结果类型', '类型', '格式', '长度', '精度', '去空格', '重复'] },
            draft.fields.map((r, i) =>
              h(
                'tr',
                { key: i },
                h(DlgNumCell, { text: i + 1 }),
                h(DlgCellInput, { value: r.name, onChange: (v) => setRow(i, 'name', v) }),
                h(DlgCellInput, { value: r.xpath, onChange: (v) => setRow(i, 'xpath', v) }),
                h(DlgCellSelect, { value: r.element_type || 'node', options: ['node', 'attribute'], onChange: (v) => setRow(i, 'element_type', v) }),
                h(DlgCellSelect, { value: r.result_type || 'valueof', options: ['valueof', 'singlenode'], onChange: (v) => setRow(i, 'result_type', v) }),
                h(DlgCellSelect, { value: r.type || 'String', options: FIELD_TYPES, onChange: (v) => setRow(i, 'type', v) }),
                h(DlgCellInput, { value: r.format, onChange: (v) => setRow(i, 'format', v), style: { width: 70 } }),
                h(DlgCellInput, { value: r.length, onChange: (v) => setRow(i, 'length', v), style: { width: 50 } }),
                h(DlgCellInput, { value: r.precision, onChange: (v) => setRow(i, 'precision', v), style: { width: 50 } }),
                h(DlgCellSelect, { value: r.trim_type || 'none', options: TRIM_TYPES, onChange: (v) => setRow(i, 'trim_type', v) }),
                h('td', { style: { textAlign: 'center' } }, h('input', { type: 'checkbox', checked: r.repeat !== 'N', onChange: (e) => setRow(i, 'repeat', e.target.checked ? 'Y' : 'N') })),
                h(DlgDelCell, { onClick: () => delRow(i) })
              )
            )
          )
        )
      );
    }

    // ----------------------------------------------------------- 字段选择

    function readSelectValuesDraft(el) {
      const select = [];
      const remove = [];
      const meta = [];
      let unspecified = false;
      const fields = childEl(el, 'fields');
      if (fields) {
        unspecified = getText(fields, 'select_unspecified', 'N').trim().toUpperCase() === 'Y';
        for (const c of Array.from(fields.children)) {
          if (c.localName === 'field') select.push({ name: getText(c, 'name', ''), rename: getText(c, 'rename', ''), length: getText(c, 'length', ''), precision: getText(c, 'precision', '') });
          else if (c.localName === 'remove') remove.push({ name: getText(c, 'name', '') });
          else if (c.localName === 'meta') meta.push({
            name: getText(c, 'name', ''),
            rename: getText(c, 'rename', ''),
            type: getText(c, 'type', ''),
            length: getText(c, 'length', ''),
            precision: getText(c, 'precision', ''),
            conversion_mask: getText(c, 'conversion_mask', ''),
            date_format_lenient: getText(c, 'date_format_lenient', ''),
            date_format_locale: getText(c, 'date_format_locale', ''),
            lenient_string_to_number: getText(c, 'lenient_string_to_number', ''),
            encoding: getText(c, 'encoding', ''),
            decimal: getText(c, 'decimal', ''),
            grouping: getText(c, 'grouping', ''),
            currency: getText(c, 'currency', ''),
            storage_type: getText(c, 'storage_type', ''),
          });
        }
      }
      return { name: getText(el, 'name', ''), description: getText(el, 'description', ''), select, remove, meta, unspecified };
    }

    function writeSelectValuesDraft(el, d) {
      setStepText(el, 'name', String(d.name || '').trim() || getText(el, 'name', '字段选择'));
      setStepText(el, 'description', d.description || '');
      const doc = el.ownerDocument;
      const list = ensureChild(el, 'fields');
      for (const c of Array.from(list.children)) list.removeChild(c);
      const add = (parent, tag, text) => {
        const n = doc.createElement(tag);
        n.textContent = text === undefined || text === null ? '' : String(text);
        parent.appendChild(n);
        return n;
      };
      for (const r of d.select) {
        const f = doc.createElement('field');
        add(f, 'name', r.name || '');
        add(f, 'rename', r.rename || '');
        add(f, 'length', r.length || '');
        add(f, 'precision', r.precision || '');
        list.appendChild(f);
      }
      add(list, 'select_unspecified', d.unspecified ? 'Y' : 'N');
      for (const r of d.remove) {
        const rm = doc.createElement('remove');
        add(rm, 'name', r.name || '');
        list.appendChild(rm);
      }
      for (const r of d.meta) {
        const m = doc.createElement('meta');
        add(m, 'name', r.name || '');
        add(m, 'rename', r.rename || '');
        add(m, 'type', r.type || '');
        add(m, 'length', r.length || '');
        add(m, 'precision', r.precision || '');
        add(m, 'conversion_mask', r.conversion_mask || '');
        if (r.date_format_lenient) add(m, 'date_format_lenient', r.date_format_lenient);
        if (r.date_format_locale) add(m, 'date_format_locale', r.date_format_locale);
        if (r.lenient_string_to_number) add(m, 'lenient_string_to_number', r.lenient_string_to_number);
        if (r.encoding) add(m, 'encoding', r.encoding);
        if (r.decimal) add(m, 'decimal', r.decimal);
        if (r.grouping) add(m, 'grouping', r.grouping);
        if (r.currency) add(m, 'currency', r.currency);
        if (r.storage_type) add(m, 'storage_type', r.storage_type);
        list.appendChild(m);
      }
    }

    function SelectValuesStepDialog({ model, item, mutate, onSelect, onClose, onCancel }) {
      const [draft, setDraft] = useState(() => readSelectValuesDraft(item.el));
      const patch = (p) => setDraft((d) => Object.assign({}, d, p));
      const setSel = (i, f, v) => setDraft((d) => Object.assign({}, d, { select: d.select.map((r, j) => (j === i ? Object.assign({}, r, { [f]: v }) : r)) }));
      const setRem = (i, v) => setDraft((d) => Object.assign({}, d, { remove: d.remove.map((r, j) => (j === i ? { name: v } : r)) }));
      const setMeta = (i, f, v) => setDraft((d) => Object.assign({}, d, { meta: d.meta.map((r, j) => (j === i ? Object.assign({}, r, { [f]: v }) : r)) }));
      const addSel = () => setDraft((d) => Object.assign({}, d, { select: d.select.concat([{ name: '', rename: '', length: '', precision: '' }]) }));
      const delSel = (i) => setDraft((d) => Object.assign({}, d, { select: d.select.filter((r, j) => j !== i) }));
      const addRem = () => setDraft((d) => Object.assign({}, d, { remove: d.remove.concat([{ name: '' }]) }));
      const delRem = (i) => setDraft((d) => Object.assign({}, d, { remove: d.remove.filter((r, j) => j !== i) }));
      const addMeta = () => setDraft((d) => Object.assign({}, d, { meta: d.meta.concat([{ name: '', rename: '', type: '', length: '', precision: '', conversion_mask: '' }]) }));
      const delMeta = (i) => setDraft((d) => Object.assign({}, d, { meta: d.meta.filter((r, j) => j !== i) }));
      const ok = () => {
        const nm = applyStepDraft(model, item, draft, mutate, writeSelectValuesDraft);
        onSelect(nm);
        onClose();
      };
      return h(
        StepDialogShell,
        { item, onClose, onCancel, ok, note: '选择/修改、删除、元数据都写回 <fields> 标准结构' },
        h(DlgRow, { label: '步骤名称' }, h(DlgInput, { value: draft.name, autoFocus: true, onChange: (v) => patch({ name: v }) })),
        h(DlgRow, { label: '描述' }, h(DlgInput, { value: draft.description, onChange: (v) => patch({ description: v }) })),
        h(DlgRow, { label: ' ' }, h(DlgCheck, { checked: draft.unspecified, onChange: (v) => patch({ unspecified: v }), label: '包含未选择的字段并按名称排序' })),
        h(
          DlgSection,
          { title: '选择和修改（' + draft.select.length + ' 行）', extra: h('button', { className: 'kettle-btn', onClick: addSel }, '＋ 添加一行') },
          h(
            DlgTable,
            { cols: ['#', '字段名', '改名', '长度', '精度', ''] },
            draft.select.map((r, i) =>
              h(
                'tr',
                { key: i },
                h(DlgNumCell, { text: i + 1 }),
                h(DlgCellInput, { value: r.name, onChange: (v) => setSel(i, 'name', v) }),
                h(DlgCellInput, { value: r.rename, onChange: (v) => setSel(i, 'rename', v) }),
                h(DlgCellInput, { value: r.length, onChange: (v) => setSel(i, 'length', v), style: { width: 60 } }),
                h(DlgCellInput, { value: r.precision, onChange: (v) => setSel(i, 'precision', v), style: { width: 60 } }),
                h(DlgDelCell, { onClick: () => delSel(i) })
              )
            )
          )
        ),
        h(
          DlgSection,
          { title: '删除（' + draft.remove.length + ' 行）', extra: h('button', { className: 'kettle-btn', onClick: addRem }, '＋ 添加一行') },
          h(
            DlgTable,
            { cols: ['#', '字段名', ''] },
            draft.remove.map((r, i) =>
              h('tr', { key: i }, h(DlgNumCell, { text: i + 1 }), h(DlgCellInput, { value: r.name, onChange: (v) => setRem(i, v) }), h(DlgDelCell, { onClick: () => delRem(i) }))
            )
          )
        ),
        h(
          DlgSection,
          { title: '元数据（' + draft.meta.length + ' 行）', extra: h('button', { className: 'kettle-btn', onClick: addMeta }, '＋ 添加一行') },
          h(
            DlgTable,
            { cols: ['#', '字段名', '改名', '类型', '转换格式', '长度', '精度', ''] },
            draft.meta.map((r, i) =>
              h(
                'tr',
                { key: i },
                h(DlgNumCell, { text: i + 1 }),
                h(DlgCellInput, { value: r.name, onChange: (v) => setMeta(i, 'name', v) }),
                h(DlgCellInput, { value: r.rename, onChange: (v) => setMeta(i, 'rename', v) }),
                h(DlgCellSelect, { value: r.type, options: FIELD_TYPES, onChange: (v) => setMeta(i, 'type', v) }),
                h(DlgCellInput, { value: r.conversion_mask, onChange: (v) => setMeta(i, 'conversion_mask', v) }),
                h(DlgCellInput, { value: r.length, onChange: (v) => setMeta(i, 'length', v), style: { width: 60 } }),
                h(DlgCellInput, { value: r.precision, onChange: (v) => setMeta(i, 'precision', v), style: { width: 60 } }),
                h(DlgDelCell, { onClick: () => delMeta(i) })
              )
            )
          )
        )
      );
    }

    // ----------------------------------------------------------- 值映射

    function readValueMapperDraft(el) {
      return {
        name: getText(el, 'name', ''),
        description: getText(el, 'description', ''),
        fieldToUse: getText(el, 'field_to_use', ''),
        targetField: getText(el, 'target_field', ''),
        nonMatchDefault: getText(el, 'non_match_default', ''),
        fields: readRows(el, 'fields', 'field', ['source_value', 'target_value']),
      };
    }

    function writeValueMapperDraft(el, d) {
      setStepText(el, 'name', String(d.name || '').trim() || getText(el, 'name', '值映射'));
      setStepText(el, 'description', d.description || '');
      setStepText(el, 'field_to_use', d.fieldToUse || '');
      setStepText(el, 'target_field', d.targetField || '');
      setStepText(el, 'non_match_default', d.nonMatchDefault || '');
      writeRows(el, 'fields', 'field', ['source_value', 'target_value'], d.fields);
    }

    function ValueMapperStepDialog({ model, item, mutate, onSelect, onClose, onCancel }) {
      const [draft, setDraft] = useState(() => readValueMapperDraft(item.el));
      const patch = (p) => setDraft((d) => Object.assign({}, d, p));
      const setRow = (i, f, v) => setDraft((d) => Object.assign({}, d, { fields: d.fields.map((r, j) => (j === i ? Object.assign({}, r, { [f]: v }) : r)) }));
      const addRow = () => setDraft((d) => Object.assign({}, d, { fields: d.fields.concat([{ source_value: '', target_value: '' }]) }));
      const delRow = (i) => setDraft((d) => Object.assign({}, d, { fields: d.fields.filter((r, j) => j !== i) }));
      const names = incomingNames(model, item);
      const ok = () => {
        const nm = applyStepDraft(model, item, draft, mutate, writeValueMapperDraft);
        onSelect(nm);
        onClose();
      };
      return h(
        StepDialogShell,
        { item, onClose, onCancel, ok },
        h(DlgRow, { label: '步骤名称' }, h(DlgInput, { value: draft.name, autoFocus: true, onChange: (v) => patch({ name: v }) })),
        h(DlgRow, { label: '描述' }, h(DlgInput, { value: draft.description, onChange: (v) => patch({ description: v }) })),
        h(DlgRow, { label: '使用字段' }, h(DlgCombo, { id: 'kettle-vm-field', value: draft.fieldToUse, options: names, onChange: (v) => patch({ fieldToUse: v }) })),
        h(DlgRow, { label: '目标字段' }, h(DlgInput, { value: draft.targetField, placeholder: '留空表示覆盖原字段', onChange: (v) => patch({ targetField: v }) })),
        h(DlgRow, { label: '不匹配时默认值' }, h(DlgInput, { value: draft.nonMatchDefault, onChange: (v) => patch({ nonMatchDefault: v }) })),
        h(
          DlgSection,
          { title: '字段映射（' + draft.fields.length + ' 行）', extra: h('button', { className: 'kettle-btn', onClick: addRow }, '＋ 添加一行') },
          h(
            DlgTable,
            { cols: ['#', '源值', '目标值', ''] },
            draft.fields.map((r, i) =>
              h(
                'tr',
                { key: i },
                h(DlgNumCell, { text: i + 1 }),
                h(DlgCellInput, { value: r.source_value, onChange: (v) => setRow(i, 'source_value', v) }),
                h(DlgCellInput, { value: r.target_value, onChange: (v) => setRow(i, 'target_value', v) }),
                h(DlgDelCell, { onClick: () => delRow(i) })
              )
            )
          )
        )
      );
    }

    // ----------------------------------------------------------- JSON 输出

    const JSON_OPERATION_TYPES = ['outputvalue', 'writetofile', 'both'];

    function readJsonOutputDraft(el) {
      const file = childEl(el, 'file');
      return {
        name: getText(el, 'name', ''),
        description: getText(el, 'description', ''),
        outputValue: getText(el, 'outputValue', ''),
        jsonBloc: getText(el, 'jsonBloc', ''),
        nrRowsInBloc: getText(el, 'nrRowsInBloc', '0'),
        operationType: getText(el, 'operation_type', 'outputvalue'),
        compatibilityMode: flagOf(el, 'compatibility_mode'),
        encoding: getText(el, 'encoding', 'UTF-8'),
        addToResult: flagOf(el, 'AddToResult'),
        fileName: file ? getText(file, 'name', '') : '',
        extension: file ? getText(file, 'extention', 'json') : 'json',
        append: file ? flagOf(file, 'append') : false,
        split: file ? flagOf(file, 'split') : false,
        hasPartNo: file ? flagOf(file, 'haspartno') : false,
        addDate: file ? flagOf(file, 'add_date') : false,
        addTime: file ? flagOf(file, 'add_time') : false,
        createParent: file ? flagOf(file, 'create_parent_folder') : false,
        fields: readRows(el, 'fields', 'field', ['name', 'element']),
      };
    }

    function writeJsonOutputDraft(el, d) {
      setStepText(el, 'name', String(d.name || '').trim() || getText(el, 'name', 'JSON输出'));
      setStepText(el, 'description', d.description || '');
      setStepText(el, 'outputValue', d.outputValue || '');
      setStepText(el, 'jsonBloc', d.jsonBloc || '');
      setStepText(el, 'nrRowsInBloc', d.nrRowsInBloc || '0');
      setStepText(el, 'operation_type', d.operationType || 'outputvalue');
      setStepText(el, 'compatibility_mode', d.compatibilityMode ? 'Y' : 'N');
      setStepText(el, 'encoding', d.encoding || 'UTF-8');
      setStepText(el, 'AddToResult', d.addToResult ? 'Y' : 'N');
      const file = ensureChild(el, 'file');
      setStepText(file, 'name', d.fileName || '');
      setStepText(file, 'extention', d.extension || 'json');
      setStepText(file, 'append', d.append ? 'Y' : 'N');
      setStepText(file, 'split', d.split ? 'Y' : 'N');
      setStepText(file, 'haspartno', d.hasPartNo ? 'Y' : 'N');
      setStepText(file, 'add_date', d.addDate ? 'Y' : 'N');
      setStepText(file, 'add_time', d.addTime ? 'Y' : 'N');
      setStepText(file, 'create_parent_folder', d.createParent ? 'Y' : 'N');
      writeRows(el, 'fields', 'field', ['name', 'element'], d.fields);
    }

    function JsonOutputStepDialog({ model, item, mutate, onSelect, onClose, onCancel }) {
      const [draft, setDraft] = useState(() => readJsonOutputDraft(item.el));
      const patch = (p) => setDraft((d) => Object.assign({}, d, p));
      const setRow = (i, f, v) => setDraft((d) => Object.assign({}, d, { fields: d.fields.map((r, j) => (j === i ? Object.assign({}, r, { [f]: v }) : r)) }));
      const addRow = () => setDraft((d) => Object.assign({}, d, { fields: d.fields.concat([{ name: '', element: '' }]) }));
      const delRow = (i) => setDraft((d) => Object.assign({}, d, { fields: d.fields.filter((r, j) => j !== i) }));
      const names = incomingNames(model, item);
      const writeFile = draft.operationType === 'writetofile' || draft.operationType === 'both';
      const ok = () => {
        const nm = applyStepDraft(model, item, draft, mutate, writeJsonOutputDraft);
        onSelect(nm);
        onClose();
      };
      return h(
        StepDialogShell,
        { item, onClose, onCancel, ok },
        h(DlgRow, { label: '步骤名称' }, h(DlgInput, { value: draft.name, autoFocus: true, onChange: (v) => patch({ name: v }) })),
        h(DlgRow, { label: '描述' }, h(DlgInput, { value: draft.description, onChange: (v) => patch({ description: v }) })),
        h(DlgRow, { label: '输出值' }, h(DlgCombo, { id: 'kettle-jo-out', value: draft.outputValue, options: names, onChange: (v) => patch({ outputValue: v }) })),
        h(DlgRow, { label: 'JSON 块名' }, h(DlgInput, { value: draft.jsonBloc, onChange: (v) => patch({ jsonBloc: v }) })),
        h(DlgRow, { label: '每个块的行数' }, h(DlgInput, { value: draft.nrRowsInBloc, small: true, onChange: (v) => patch({ nrRowsInBloc: v }) })),
        h(DlgRow, { label: '操作' }, h(DlgSelect, { value: draft.operationType || 'outputvalue', options: JSON_OPERATION_TYPES, onChange: (v) => patch({ operationType: v }) })),
        h(DlgRow, { label: '编码' }, h(DlgInput, { value: draft.encoding, small: true, onChange: (v) => patch({ encoding: v }) })),
        h(DlgRow, { label: ' ' }, h(DlgCheck, { checked: draft.compatibilityMode, onChange: (v) => patch({ compatibilityMode: v }), label: '兼容模式' }), h(DlgCheck, { checked: draft.addToResult, onChange: (v) => patch({ addToResult: v }), label: '添加到结果' })),
        writeFile
          ? h(
              React.Fragment,
              null,
              h(DlgSection, { title: '文件' }, null),
              h(DlgRow, { label: '文件名' }, h(DlgInput, { value: draft.fileName, onChange: (v) => patch({ fileName: v }) })),
              h(DlgRow, { label: '扩展名' }, h(DlgInput, { value: draft.extension, small: true, onChange: (v) => patch({ extension: v }) })),
              h(DlgRow, { label: ' ' }, h(DlgCheck, { checked: draft.append, onChange: (v) => patch({ append: v }), label: '追加' }), h(DlgCheck, { checked: draft.split, onChange: (v) => patch({ split: v }), label: '按步骤拆分' }), h(DlgCheck, { checked: draft.hasPartNo, onChange: (v) => patch({ hasPartNo: v }), label: '带分片号' }), h(DlgCheck, { checked: draft.addDate, onChange: (v) => patch({ addDate: v }), label: '日期' }), h(DlgCheck, { checked: draft.addTime, onChange: (v) => patch({ addTime: v }), label: '时间' }), h(DlgCheck, { checked: draft.createParent, onChange: (v) => patch({ createParent: v }), label: '创建父目录' }))
            )
          : null,
        h(
          DlgSection,
          { title: '字段（' + draft.fields.length + ' 行）', extra: h('button', { className: 'kettle-btn', onClick: addRow }, '＋ 添加一行') },
          h(
            DlgTable,
            { cols: ['#', '字段名', '元素名', ''] },
            draft.fields.map((r, i) =>
              h(
                'tr',
                { key: i },
                h(DlgNumCell, { text: i + 1 }),
                h(DlgCellInput, { value: r.name, onChange: (v) => setRow(i, 'name', v) }),
                h(DlgCellInput, { value: r.element, onChange: (v) => setRow(i, 'element', v) }),
                h(DlgDelCell, { onClick: () => delRow(i) })
              )
            )
          )
        )
      );
    }

    const STEP_EDITORS = {
      Update: UpdateStepDialog,
      FilterRows: FilterRowsStepDialog,
      TableInput: TableInputStepDialog,
      TableOutput: TableOutputStepDialog,
      InsertUpdate: InsertUpdateStepDialog,
      Constant: ConstantStepDialog,
      GetSystemInfo: SystemInfoStepDialog,
      SystemInfo: SystemInfoStepDialog,
      GetXMLData: XmlInputStepDialog,
      XMLInput: XmlInputStepDialog,
      SelectValues: SelectValuesStepDialog,
      ValueMapper: ValueMapperStepDialog,
      JSONOutput: JsonOutputStepDialog,
    };


    function BottomPanel({ model, issues, tab, setTab, run, gen, rowCount, setRowCount, onTest, onGen }) {
      const notOk = issues.filter((p) => p.level !== 'ok');
      const tabs = [
        ['issues', '问题' + (notOk.length ? ' (' + notOk.length + ')' : '')],
        ['results', '测试结果' + (run ? ' (' + run.steps.length + ')' : '')],
        ['data', '测试数据' + (gen ? ' (' + gen.length + ')' : '')],
        ['connections', '连接 (' + model.connections.length + ')'],
      ];
      let body = null;

      if (tab === 'issues') {
        body = issues.length
          ? h(
              'div',
              { className: 'kettle-issues' },
              issues.map((p, i) =>
                h('div', { key: i, className: 'kettle-issue' }, h('span', { className: 'kettle-dot kettle-dot-' + p.level }), h('span', null, p.text))
              )
            )
          : h('div', { className: 'kettle-muted' }, '没有可显示的问题。');
      } else if (tab === 'results') {
        if (!run) {
          body = h(
            'div',
            null,
            h('div', { className: 'kettle-muted', style: { marginBottom: 6 } }, '尚未试跑。试跑会在浏览器内用生成的测试数据模拟步骤，不连接数据库。'),
            h('button', { className: 'kettle-btn kettle-btn-primary', onClick: onTest }, '▶ 试跑')
          );
        } else {
          body = h(
            'div',
            null,
            h(
              'div',
              { className: 'kettle-pane-head' },
              h('span', null, '测试行数'),
              h('input', {
                className: 'kettle-input kettle-input-sm',
                type: 'number',
                min: 1,
                max: 50,
                value: rowCount,
                onChange: (e) => setRowCount(clampInt(e.target.value, 1, 50, 8)),
              }),
              h('button', { className: 'kettle-btn kettle-btn-primary', onClick: onTest }, '▶ 重新试跑'),
              h('span', { className: 'kettle-muted' }, run.ok ? '试跑通过' : '存在问题')
            ),
            run.errors.map((msg, i) =>
              h('div', { key: 'err' + i, className: 'kettle-issue' }, h('span', { className: 'kettle-dot kettle-dot-error' }), h('span', null, msg))
            ),
            run.steps.map((s) =>
              h(
                'details',
                { key: s.name, className: 'kettle-result' },
                h(
                  'summary',
                  null,
                  h('span', { className: 'kettle-dot kettle-dot-' + s.status }),
                  h('span', { className: 'kettle-result-name' }, s.name),
                  h('span', { className: 'kettle-muted' }, s.label !== s.type ? s.label + ' / ' + s.type : s.type),
                  h('span', { className: 'kettle-muted' }, s.inputCount + ' → ' + s.outputCount + ' 行'),
                  h('span', { className: 'kettle-muted', style: { marginLeft: 'auto' } }, s.ms + ' ms')
                ),
                h('div', { className: 'kettle-result-body' }, h('div', { className: 'kettle-msg' }, s.message), h(RowTable, { rows: s.preview }))
              )
            )
          );
        }
      } else if (tab === 'data') {
        if (!gen) {
          body = h(
            'div',
            null,
            h(
              'div',
              { className: 'kettle-muted', style: { marginBottom: 6 } },
              '根据「表输入」的 SQL 字段或「生成记录」的字段定义生成测试数据，不读取真实数据库。'
            ),
            h('button', { className: 'kettle-btn kettle-btn-primary', onClick: onGen }, '生成测试数据')
          );
        } else if (!gen.length) {
          body = h('div', { className: 'kettle-muted' }, '没有可生成测试数据的步骤（表输入 / 生成记录）。');
        } else {
          body = h(
            'div',
            null,
            h(
              'div',
              { className: 'kettle-pane-head' },
              h('span', null, '行数'),
              h('input', {
                className: 'kettle-input kettle-input-sm',
                type: 'number',
                min: 1,
                max: 50,
                value: rowCount,
                onChange: (e) => setRowCount(clampInt(e.target.value, 1, 50, 8)),
              }),
              h('button', { className: 'kettle-btn', onClick: onGen }, '重新生成')
            ),
            gen.map((g, i) =>
              h(
                'div',
                { key: g.name + ':' + i, className: 'kettle-gen' },
                h(
                  'div',
                  { className: 'kettle-gen-head' },
                  h('b', null, g.name),
                  h('span', { className: 'kettle-muted' }, g.columns.join(', ') || '（无字段）')
                ),
                g.note
                  ? h('div', { className: 'kettle-issue' }, h('span', { className: 'kettle-dot kettle-dot-warn' }), h('span', null, g.note))
                  : null,
                h(RowTable, { rows: g.rows })
              )
            )
          );
        }
      } else {
        if (!model.connections.length) {
          body = h('div', { className: 'kettle-muted' }, '文件里没有数据库连接定义。');
        } else {
          body = h(
            'div',
            { className: 'kettle-tablewrap' },
            h(
              'table',
              { className: 'kettle-table' },
              h('thead', null, h('tr', null, ['名称', '主机', '数据库', '端口', '用户'].map((c) => h('th', { key: c }, c)))),
              h(
                'tbody',
                null,
                model.connections.map((c, i) =>
                  h('tr', { key: i }, h('td', null, c.name), h('td', null, c.server), h('td', null, c.database), h('td', null, c.port), h('td', null, c.username))
                )
              )
            )
          );
        }
      }

      return h(
        'div',
        { className: 'kettle-bottom' },
        h(
          'div',
          { className: 'kettle-tabs' },
          tabs.map(([id, label]) =>
            h('button', { key: id, className: 'kettle-tab' + (tab === id ? ' kettle-tab-active' : ''), onClick: () => setTab(id) }, label)
          )
        ),
        h('div', { className: 'kettle-bottom-body' }, body)
      );
    }

    function EmptyState({ onPick, dragging }) {
      return h(
        'div',
        { className: 'kettle-empty' },
        h('div', { className: 'kettle-empty-title' }, 'Kettle 转换工作台'),
        h(
          'div',
          { className: 'kettle-empty-drop' + (dragging ? ' kettle-empty-drop-active' : '') },
          h('div', { className: 'kettle-muted', style: { lineHeight: 1.7 } }, '把 .ktr / .kjb 文件拖到这里，或点击选择文件。', h('br'), '文件只在本机解析，不会上传。'),
          h('button', { className: 'kettle-btn kettle-btn-primary', onClick: onPick }, '选择 .ktr / .kjb 文件')
        )
      );
    }

    function Palette({ kind, onAdd }) {
      const [q, setQ] = useState('');
      const groups = PALETTE[kind] || [];
      const query = q.trim().toLowerCase();
      const match = (t) => !query || typeLabel(t).toLowerCase().includes(query) || t.toLowerCase().includes(query);
      const any = groups.some((g) => g.types.some(match));
      return h(
        'div',
        { className: 'kettle-palette' },
        h('div', { className: 'kettle-palette-title' }, '添加步骤'),
        h('input', {
          className: 'kettle-input kettle-palette-search',
          type: 'text',
          placeholder: '搜索步骤名称或类型…',
          value: q,
          onChange: (e) => setQ(e.target.value),
        }),
        groups.map((g) => {
          const types = g.types.filter(match);
          if (!types.length) return null;
          return h(
            'div',
            { key: g.title },
            h('div', { className: 'kettle-palette-cat' }, g.title),
            types.map((t) =>
              h(
                'button',
                {
                  key: t,
                  className: 'kettle-palette-item',
                  title: '点击添加到画布：' + typeLabel(t) + ' (' + t + ')',
                  onClick: () => onAdd(t),
                },
                h(
                  'span',
                  {
                    className: 'kettle-palette-ico',
                    style: {
                      color: categoryColor(t),
                      borderColor: 'color-mix(in srgb, ' + categoryColor(t) + ' 55%, transparent)',
                      background: 'color-mix(in srgb, ' + categoryColor(t) + ' 13%, #ffffff)',
                    },
                  },
                  iconGlyph(t)
                ),
                h('span', { className: 'kettle-palette-name' }, typeLabel(t))
              )
            )
          );
        }),
        !any ? h('div', { className: 'kettle-palette-empty' }, '没有匹配的步骤') : null,
        h('div', { className: 'kettle-muted', style: { padding: '4px 8px 8px', lineHeight: 1.6 } }, '点击添加到画布，然后拖动位置、双击编辑属性，鼠标移到步骤上从右侧圆点拖出连线。')
      );
    }

    function KettleApp() {
      const [doc, setDoc] = useState(null);
      const [meta, setMeta] = useState(null);
      const [rev, setRev] = useState(0);
      const [dirty, setDirty] = useState(false);
      const [selected, setSelected] = useState(null);
      const [selectedHop, setSelectedHop] = useState(null);
      const [editing, setEditing] = useState(null);
      const [tab, setTab] = useState('issues');
      const [run, setRun] = useState(null);
      const [gen, setGen] = useState(null);
      const [rowCount, setRowCount] = useState(8);
      const [view, setView] = useState({ tx: 40, ty: 40, scale: 1 });
      const [livePos, setLivePos] = useState(null);
      const [error, setError] = useState('');
      const [toast, setToast] = useState('');
      const [dragging, setDragging] = useState(false);
      const [undoStack, setUndoStack] = useState([]);
      const [redoStack, setRedoStack] = useState([]);
      const [linkDrag, setLinkDrag] = useState(null);

      const canvasRef = useRef(null);
      const fileRef = useRef(null);
      const interactionRef = useRef(null);
      const viewRef = useRef(view);
      const toastTimer = useRef(0);
      const docRef = useRef(null);
      const metaRef = useRef(null);
      const originalXmlRef = useRef('');
      const restoredRef = useRef(false);
      const editSnapRef = useRef(null);
      const lastClickRef = useRef({ name: null, t: 0 });
      const bridgeRef = useRef({ opened: false, lastEditRev: 0 });
      viewRef.current = view;
      docRef.current = doc;
      metaRef.current = meta;

      const showToast = useCallback((msg) => {
        setToast(msg);
        if (toastTimer.current) clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(''), 2600);
      }, []);

      const notifyBridgeOpen = useCallback((fileName, kind, xmlText) => {
        const bridge = bridgeRef.current;
        postBridgeState({ type: 'open', fileName, kind, xml: xmlText, dirty: false }).then((res) => {
          if (res && res.ok) {
            bridge.lastEditRev = res.editRev || 0;
            bridge.opened = true;
          }
        });
      }, []);

      const restoreSavedDocument = useCallback((saved) => {
        if (!saved || typeof saved.fileName !== 'string' || !saved.fileName) return false;
        const xml =
          typeof saved.xml === 'string' && saved.xml
            ? saved.xml
            : typeof saved.currentXml === 'string'
              ? saved.currentXml
              : '';
        if (!xml) return false;
        try {
          const parsed = parseKettleText(xml, saved.fileName);
          const originalXml = typeof saved.originalXml === 'string' && saved.originalXml ? saved.originalXml : xml;
          originalXmlRef.current = originalXml;
          setDoc(parsed.doc);
          setMeta({ kind: parsed.kind, fileName: saved.fileName });
          setSelected(null);
          setSelectedHop(null);
          setEditing(null);
          setRun(null);
          setGen(null);
          setTab('issues');
          setError('');
          setDirty(saved.dirty === true);
          setRev((r) => r + 1);
          postBridgeState({ type: 'open', fileName: saved.fileName, kind: parsed.kind, xml: originalXml, dirty: false }).then((res) => {
            if (!res || !res.ok) return;
            bridgeRef.current.lastEditRev = res.editRev || 0;
            bridgeRef.current.opened = true;
            if (saved.dirty === true) {
              postBridgeState({ type: 'change', fileName: saved.fileName, kind: parsed.kind, xml, dirty: true });
            }
          });
          return true;
        } catch (e) {
          return false;
        }
      }, []);

      useEffect(() => {
        if (restoredRef.current) return undefined;
        restoredRef.current = true;
        let localSavedAt = 0;
        const local = readLocalSaved();
        if (local && restoreSavedDocument(local)) localSavedAt = typeof local.savedAt === 'number' ? local.savedAt : 0;
        let cancelled = false;
        fetch(bridgeUrl('/sync?since=0'), { cache: 'no-store' })
          .then((r) => r.json())
          .then((data) => {
            if (cancelled || !data || !data.ok || !data.saved) return;
            const s = data.saved;
            const hostSavedAt = typeof s.savedAt === 'number' ? s.savedAt : 0;
            if (hostSavedAt <= localSavedAt || !s.fileName) return;
            restoreSavedDocument({
              fileName: s.fileName,
              xml: s.dirty && s.currentXml ? s.currentXml : s.originalXml || s.currentXml,
              originalXml: s.originalXml,
              dirty: s.dirty === true,
              savedAt: hostSavedAt,
            });
          })
          .catch(() => {});
        return () => {
          cancelled = true;
        };
      }, [restoreSavedDocument]);

      useEffect(() => {
        return () => {
          if (toastTimer.current) clearTimeout(toastTimer.current);
        };
      }, []);

      useEffect(() => {
        const bridge = bridgeRef.current;
        let stopped = false;
        const tick = async () => {
          if (stopped || !bridge.opened || !metaRef.current) return;
          try {
            const res = await fetch(bridgeUrl('/sync?since=' + bridge.lastEditRev), { cache: 'no-store' });
            const data = await res.json();
            if (stopped || !data || !data.ok) return;
            if (data.edit && typeof data.edit.xml === 'string' && data.edit.rev > bridge.lastEditRev) {
              bridge.lastEditRev = data.edit.rev;
              const fileName = metaRef.current ? metaRef.current.fileName : 'kettle.ktr';
              try {
                const parsed = parseKettleText(data.edit.xml, fileName);
                setDoc(parsed.doc);
                setMeta({ kind: parsed.kind, fileName });
                setSelected(null);
                setSelectedHop(null);
                setEditing(null);
                setDirty(true);
                setRev((r) => r + 1);
                showToast('助手已更新转换内容');
              } catch (err) {
                showToast('助手修改的 XML 解析失败');
              }
            }
          } catch (e) {
            /* bridge offline; keep polling */
          }
        };
        const timer = setInterval(tick, 1200);
        return () => {
          stopped = true;
          clearInterval(timer);
        };
      }, [showToast]);

      useEffect(() => {
        return () => {
          const bridge = bridgeRef.current;
          if (!bridge.opened) return;
          bridge.opened = false;
          try {
            fetch(bridgeUrl('/state'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ type: 'close' }),
              keepalive: true,
            });
          } catch (e) {
            /* ignore */
          }
        };
      }, []);

      useEffect(() => {
        const onPageHide = () => {
          const bridge = bridgeRef.current;
          if (!bridge.opened) return;
          bridge.opened = false;
          try {
            fetch(bridgeUrl('/state'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ type: 'close' }),
              keepalive: true,
            });
          } catch (e) {
            /* ignore */
          }
        };
        window.addEventListener('pagehide', onPageHide);
        return () => window.removeEventListener('pagehide', onPageHide);
      }, []);

      useEffect(() => {
        if (!doc || !meta || !dirty) return undefined;
        const timer = setTimeout(() => {
          const bridge = bridgeRef.current;
          if (!bridge.opened) return;
          let xml = '';
          try {
            xml = serializeDoc(doc);
          } catch (e) {
            return;
          }
          postBridgeState({ type: 'change', fileName: meta.fileName, kind: meta.kind, xml, dirty: true });
        }, 350);
        return () => clearTimeout(timer);
      }, [doc, meta, rev, dirty]);

      useEffect(() => {
        if (!doc || !meta) return undefined;
        const timer = setTimeout(() => {
          try {
            const xml = serializeDoc(doc);
            writeLocalSaved({
              fileName: meta.fileName,
              kind: meta.kind,
              xml,
              originalXml: originalXmlRef.current || xml,
              dirty: dirty === true,
              savedAt: Date.now(),
            });
          } catch (e) {
            /* persistence is best effort */
          }
        }, 250);
        return () => clearTimeout(timer);
      }, [doc, meta, rev, dirty]);

      const model = useMemo(() => {
        if (!doc || !meta) return null;
        return buildModel(doc, meta.kind, meta.fileName);
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [doc, meta, rev]);

      const issues = useMemo(() => (model ? validateModel(model) : []), [model]);

      const selectedItem = useMemo(() => {
        if (!model || selected === null) return null;
        return model.items.find((it) => it.name === selected) || null;
      }, [model, selected]);

      const fitView = useCallback(() => {
        const el = canvasRef.current;
        if (!el || !doc || !meta) return;
        const m = buildModel(doc, meta.kind, meta.fileName);
        if (!m.items.length) return;
        const W = el.clientWidth;
        const H = el.clientHeight;
        if (!W || !H) return;
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const it of m.items) {
          minX = Math.min(minX, it.x);
          minY = Math.min(minY, it.y);
          maxX = Math.max(maxX, it.x + NODE_W);
          maxY = Math.max(maxY, it.y + NODE_H);
        }
        const pad = 40;
        const sx = (W - pad * 2) / Math.max(1, maxX - minX);
        const sy = (H - pad * 2) / Math.max(1, maxY - minY);
        const scale = Math.max(0.25, Math.min(1.1, Math.min(sx, sy)));
        setView({
          scale,
          tx: (W - (maxX - minX) * scale) / 2 - minX * scale,
          ty: (H - (maxY - minY) * scale) / 2 - minY * scale,
        });
      }, [doc, meta]);

      useEffect(() => {
        if (!doc || !meta) return undefined;
        const id = requestAnimationFrame(() => fitView());
        return () => cancelAnimationFrame(id);
      }, [doc, meta, fitView]);

      const mutate = useCallback((fn) => {
        const snap = docRef.current ? serializeDoc(docRef.current) : null;
        if (snap) {
          setUndoStack((s) => {
            const list = s.slice();
            list.push(snap);
            if (list.length > UNDO_LIMIT) list.shift();
            return list;
          });
        }
        setRedoStack([]);
        fn();
        setDirty(true);
        setRev((r) => r + 1);
      }, []);

      const restoreSnapshot = useCallback((text) => {
        const parsed = parseKettleText(text, metaRef.current ? metaRef.current.fileName : 'kettle.ktr');
        setDoc(parsed.doc);
        setSelected(null);
        setSelectedHop(null);
        setEditing(null);
        setDirty(true);
        setRev((r) => r + 1);
      }, []);

      const undo = useCallback(() => {
        if (!undoStack.length) return;
        const prev = undoStack[undoStack.length - 1];
        const cur = docRef.current ? serializeDoc(docRef.current) : null;
        setUndoStack(undoStack.slice(0, -1));
        if (cur) setRedoStack((r) => r.concat([cur]));
        restoreSnapshot(prev);
        showToast('已撤销');
      }, [undoStack, restoreSnapshot, showToast]);

      const redo = useCallback(() => {
        if (!redoStack.length) return;
        const next = redoStack[redoStack.length - 1];
        const cur = docRef.current ? serializeDoc(docRef.current) : null;
        setRedoStack(redoStack.slice(0, -1));
        if (cur) {
          setUndoStack((s) => {
            const list = s.concat([cur]);
            if (list.length > UNDO_LIMIT) list.shift();
            return list;
          });
        }
        restoreSnapshot(next);
        showToast('已重做');
      }, [redoStack, restoreSnapshot, showToast]);

      useEffect(() => {
        const onKeyDown = (e) => {
          if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
          if (String(e.key || '').toLowerCase() !== 'z') return;
          const t = e.target;
          if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
          if (editing) return;
          if (!docRef.current) return;
          e.preventDefault();
          undo();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
      }, [undo, editing]);

      const addStepToCanvas = useCallback(
        (type) => {
          if (!doc || !model) return;
          const el = canvasRef.current;
          const cx = el ? (el.clientWidth / 2 - view.tx) / view.scale - NODE_W / 2 : 160;
          const cy = el ? (el.clientHeight / 2 - view.ty) / view.scale - NODE_H / 2 : 160;
          let name = '';
          mutate(() => {
            const created = addStep(doc, model, type, cx, cy);
            name = getText(created, 'name', '');
          });
          setSelected(name);
          setSelectedHop(null);
          showToast('已添加步骤：' + typeLabel(type));
        },
        [doc, model, mutate, view, showToast]
      );

      const addHopBetween = useCallback(
        (from, to) => {
          if (!doc || !model) return;
          try {
            mutate(() => addHop(doc, model, from, to));
            showToast('已添加跳线');
          } catch (err) {
            showToast('添加跳线失败：' + (err && err.message ? err.message : String(err)));
          }
        },
        [doc, model, mutate, showToast]
      );

      const handleDeleteItem = useCallback(
        (item) => {
          if (!item || !model) return;
          mutate(() => deleteItemEl(model, item));
          setSelected(null);
          setEditing(null);
          showToast('已删除步骤');
        },
        [model, mutate, showToast]
      );

      const handleDeleteHop = useCallback(
        (hop) => {
          if (!hop) return;
          mutate(() => deleteHopEl(hop));
          setSelectedHop(null);
          showToast('已删除跳线');
        },
        [mutate, showToast]
      );

      const openEditing = useCallback((it) => {
        editSnapRef.current = docRef.current ? serializeDoc(docRef.current) : null;
        setSelected(it.name);
        setSelectedHop(null);
        setEditing(it.name);
      }, []);

      const confirmEditing = useCallback(() => {
        editSnapRef.current = null;
        setEditing(null);
      }, []);

      const cancelEditing = useCallback(() => {
        const snap = editSnapRef.current;
        editSnapRef.current = null;
        if (snap) {
          try {
            const parsed = parseKettleText(snap, metaRef.current ? metaRef.current.fileName : 'kettle.ktr');
            setDoc(parsed.doc);
            setRev((r) => r + 1);
          } catch (e) {
            /* ignore snapshot restore failure */
          }
        }
        setEditing(null);
      }, []);

      const changeHopField = useCallback(
        (hop, tag, value) => {
          if (!hop) return;
          mutate(() => setText(hop.el, tag, value));
        },
        [mutate]
      );

      const loadText = useCallback(
        (text, fileName) => {
          try {
            const parsed = parseKettleText(text, fileName);
            if (parsed.items.length && parsed.items.every((it) => it.x === 0 && it.y === 0)) {
              autoLayout(parsed.doc, parsed);
            }
            setDoc(parsed.doc);
            setMeta({ kind: parsed.kind, fileName });
            setSelected(null);
            setSelectedHop(null);
            setEditing(null);
            setRun(null);
            setGen(null);
            setTab('issues');
            setError('');
            setDirty(false);
            setRev((r) => r + 1);
            setUndoStack([]);
            setRedoStack([]);
            try {
              const xmlText = serializeDoc(parsed.doc);
              originalXmlRef.current = xmlText;
              notifyBridgeOpen(fileName, parsed.kind, xmlText);
            } catch (e) {
              /* bridge is optional */
            }
          } catch (err) {
            setError('打开失败：' + (err && err.message ? err.message : String(err)));
          }
        },
        [notifyBridgeOpen]
      );

      const readFile = useCallback(
        (file) => {
          if (!file) return;
          if (typeof file.text === 'function') {
            file
              .text()
              .then((text) => loadText(text, file.name))
              .catch((err) => setError('读取文件失败：' + (err && err.message ? err.message : String(err))));
          } else {
            const reader = new FileReader();
            reader.onload = () => loadText(String(reader.result || ''), file.name);
            reader.onerror = () => setError('读取文件失败');
            reader.readAsText(file);
          }
        },
        [loadText]
      );

      const openPicker = useCallback(() => {
        if (fileRef.current) fileRef.current.click();
      }, []);

      const onPickFile = useCallback(
        (e) => {
          const file = e.target.files && e.target.files[0];
          if (file) readFile(file);
          e.target.value = '';
        },
        [readFile]
      );

      const onDragOver = useCallback((e) => {
        e.preventDefault();
        setDragging(true);
      }, []);

      const onDragLeave = useCallback((e) => {
        if (e.currentTarget === e.target) setDragging(false);
      }, []);

      const onDrop = useCallback(
        (e) => {
          e.preventDefault();
          setDragging(false);
          const fs = e.dataTransfer && e.dataTransfer.files;
          if (fs && fs.length) readFile(fs[0]);
        },
        [readFile]
      );

      const changeField = useCallback(
        (item, tag, value) => {
          mutate(() => {
            if (tag === 'name') {
              const old = item.name;
              setText(item.el, 'name', value);
              if (old !== value) renameRefs(model, old, value);
            } else {
              setText(item.el, tag, value);
            }
          });
          if (tag === 'name') setSelected(value);
        },
        [mutate, model]
      );

      const applyGroupXml = useCallback(
        (item, tag, text) => {
          try {
            mutate(() => {
              const oldEl = childEl(item.el, tag);
              if (!oldEl) throw new Error('找不到元素 <' + tag + '>');
              replaceChildXml(doc, item.el, oldEl, text);
            });
            showToast('已应用 <' + tag + '>');
          } catch (err) {
            showToast('XML 有误：' + (err && err.message ? err.message : String(err)));
          }
        },
        [mutate, doc, showToast]
      );

      const toggleHop = useCallback(
        (hop, on) => {
          mutate(() => setText(hop.el, 'enabled', on ? 'Y' : 'N'));
          showToast(on ? '跳线已启用' : '跳线已禁用');
        },
        [mutate, showToast]
      );

      const onSave = useCallback(() => {
        if (!doc || !meta) return;
        try {
          const text = serializeDoc(doc);
          const base = meta.fileName.replace(/\.(ktr|kjb|xml)$/i, '');
          const ext = meta.kind === 'ktr' ? '.ktr' : '.kjb';
          const name = base + '-edited' + ext;
          downloadText(name, text);
          setDirty(false);
          showToast('已导出 ' + name);
        } catch (err) {
          showToast('导出失败：' + (err && err.message ? err.message : String(err)));
        }
      }, [doc, meta, showToast]);

      const onCopy = useCallback(() => {
        if (!doc) return;
        try {
          const text = serializeDoc(doc);
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(
              () => showToast('已复制 XML（' + text.length + ' 字符）'),
              () => showToast('复制失败，请改用「另存为」')
            );
          } else {
            showToast('当前环境不支持剪贴板，请改用「另存为」');
          }
        } catch (err) {
          showToast('复制失败：' + (err && err.message ? err.message : String(err)));
        }
      }, [doc, showToast]);

      const onTest = useCallback(() => {
        if (!model) return;
        setRun(runTest(model, rowCount));
        setTab('results');
      }, [model, rowCount]);

      const onGen = useCallback(() => {
        if (!model) return;
        setGen(generateInputData(model, rowCount));
        setTab('data');
      }, [model, rowCount]);

      // ---- canvas interactions
      const onCanvasPointerDown = (e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setSelected(null);
        setSelectedHop(null);
        interactionRef.current = { mode: 'pan', sx: e.clientX, sy: e.clientY, tx: viewRef.current.tx, ty: viewRef.current.ty };
      };

      const onNodePointerDown = (e, it) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        const now = Date.now();
        const last = lastClickRef.current;
        lastClickRef.current = { name: it.name, t: now };
        if (last.name === it.name && now - last.t < 400) {
          lastClickRef.current = { name: null, t: 0 };
          openEditing(it);
          return;
        }
        setSelected(it.name);
        setSelectedHop(null);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch (err) {
          /* ignore */
        }
        interactionRef.current = { mode: 'node', idx: it.idx, sx: e.clientX, sy: e.clientY, ox: it.x, oy: it.y, moved: false };
      };

      const startLinkDrag = (e, it) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        e.preventDefault();
        const canvasEl = canvasRef.current;
        if (canvasEl) {
          try {
            canvasEl.setPointerCapture(e.pointerId);
          } catch (err) {
            /* ignore */
          }
        }
        interactionRef.current = { mode: 'link', from: it.name };
        setLinkDrag({ from: it.name, x: it.x + NODE_W, y: it.y + NODE_H / 2 });
      };

      const onCanvasPointerMove = (e) => {
        const itc = interactionRef.current;
        if (!itc) return;
        const dx = e.clientX - itc.sx;
        const dy = e.clientY - itc.sy;
        if (itc.mode === 'pan') {
          setView((v) => ({ ...v, tx: itc.tx + dx, ty: itc.ty + dy }));
        } else if (itc.mode === 'link') {
          const canvasEl = canvasRef.current;
          if (!canvasEl) return;
          const rect = canvasEl.getBoundingClientRect();
          const scale = viewRef.current.scale;
          const wx = (e.clientX - rect.left - viewRef.current.tx) / scale;
          const wy = (e.clientY - rect.top - viewRef.current.ty) / scale;
          setLinkDrag((ld) => (ld && ld.from === itc.from ? { ...ld, x: wx, y: wy } : ld));
        } else {
          if (Math.abs(dx) + Math.abs(dy) > 2) itc.moved = true;
          const scale = viewRef.current.scale;
          setLivePos({ idx: itc.idx, x: itc.ox + dx / scale, y: itc.oy + dy / scale });
        }
      };

      const endInteraction = (e, commit) => {
        const itc = interactionRef.current;
        interactionRef.current = null;
        if (!itc) return;
        if (itc.mode === 'pan' && false) {
          /* pan has no commit */
        } else if (commit && itc.mode === 'node' && itc.moved && doc && model) {
          const dx = e.clientX - itc.sx;
          const dy = e.clientY - itc.sy;
          const scale = viewRef.current.scale;
          const x = itc.ox + dx / scale;
          const y = itc.oy + dy / scale;
          const it = model.items.find((i) => i.idx === itc.idx);
          if (it) mutate(() => setPos(doc, it, x, y));
        } else if (commit && itc.mode === 'link') {
          let target = null;
          try {
            const el = document.elementFromPoint(e.clientX, e.clientY);
            const node = el && el.closest ? el.closest('.kettle-node') : null;
            target = node && node.getAttribute ? node.getAttribute('data-name') : null;
          } catch (err) {
            target = null;
          }
          if (target && target !== itc.from) addHopBetween(itc.from, target);
        }
        setLivePos(null);
        setLinkDrag(null);
      };

      const onCanvasPointerUp = (e) => endInteraction(e, true);
      const onCanvasPointerCancel = (e) => endInteraction(e, false);

      const onWheel = (e) => {
        if (!model) return;
        const rect = canvasRef.current.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.1 : 0.9;
        setView((v) => {
          const ns = Math.max(0.2, Math.min(2.5, v.scale * factor));
          const k = ns / v.scale;
          return { scale: ns, tx: mx - (mx - v.tx) * k, ty: my - (my - v.ty) * k };
        });
      };

      // ---- canvas rendering helpers
      const positions = useMemo(() => {
        const m = new Map();
        if (!model) return m;
        for (const it of model.items) {
          const p = livePos && livePos.idx === it.idx ? { x: livePos.x, y: livePos.y } : { x: it.x, y: it.y };
          m.set(it.idx, p);
        }
        return m;
      }, [model, livePos]);

      const byName = useMemo(() => {
        const m = new Map();
        if (!model) return m;
        for (const it of model.items) if (!m.has(it.name)) m.set(it.name, it);
        return m;
      }, [model]);

      const renderCanvas = () => {
        if (!model) return null;
        const hopEls = model.hops.map((hop, i) => {
          const a = byName.get(hop.from);
          const b = byName.get(hop.to);
          const pa = a ? positions.get(a.idx) : null;
          const pb = b ? positions.get(b.idx) : null;
          if (!pa || !pb) return null;
          const ax = pa.x + ICON_CX;
          const ay = pa.y + ICON_CY;
          const bx = pb.x + ICON_CX;
          const by = pb.y + ICON_CY;
          const dx = bx - ax;
          const dy = by - ay;
          if (dx === 0 && dy === 0) return null;
          let d = '';
          let gx = 0;
          let gy = 0;
          if (Math.abs(dx) >= NODE_W * 0.6) {
            const right = dx > 0;
            const sx = ax + (right ? ICON / 2 : -ICON / 2);
            const sy = ay;
            const tx = bx + (right ? -ICON / 2 : ICON / 2);
            const ty = by;
            if (Math.abs(sy - ty) < 1) {
              d = 'M ' + sx + ' ' + sy + ' L ' + tx + ' ' + ty;
            } else {
              const mx = (sx + tx) / 2;
              d =
                'M ' + sx + ' ' + sy +
                ' L ' + mx + ' ' + sy +
                ' L ' + mx + ' ' + ty +
                ' L ' + tx + ' ' + ty;
            }
            gx = sx + (right ? 12 : -12);
            gy = sy - 10;
          } else {
            const down = dy >= 0;
            const sx = ax;
            const sy = ay + (down ? ICON / 2 : -ICON / 2);
            const tx = bx;
            const ty = by + (down ? -ICON / 2 : ICON / 2);
            if (Math.abs(sx - tx) < 1) {
              d = 'M ' + sx + ' ' + sy + ' L ' + tx + ' ' + ty;
            } else {
              const my = (sy + ty) / 2;
              d =
                'M ' + sx + ' ' + sy +
                ' L ' + sx + ' ' + my +
                ' L ' + tx + ' ' + my +
                ' L ' + tx + ' ' + ty;
            }
            gx = sx + 10;
            gy = sy + (down ? 12 : -12);
          }
          return h(
            'g',
            {
              key: 'hop' + i,
              className: 'kettle-hop' + (hop.enabled ? '' : ' kettle-hop-off') + (selectedHop === i ? ' kettle-hop-sel' : ''),
              onPointerDown: (e) => {
                if (e.button !== 0) return;
                e.stopPropagation();
                setSelectedHop(i);
                setSelected(null);
              },
            },
            h('path', { d, className: 'kettle-hop-hit' }),
            h('path', { d, markerEnd: 'url(#kettle-arrow)' }),
            h('circle', { cx: gx, cy: gy, r: 6.5, fill: hop.enabled ? '#2f9e44' : '#dc2626', stroke: '#ffffff', strokeWidth: 1 }),
            h(
              'text',
              { x: gx, y: gy + 3.2, textAnchor: 'middle', fill: '#ffffff', fontSize: 8, fontWeight: 700 },
              hop.enabled ? '✓' : '✕'
            )
          );
        });

        const linkPreview = (() => {
          if (!linkDrag) return null;
          const a = byName.get(linkDrag.from);
          const pa = a ? positions.get(a.idx) : null;
          if (!pa) return null;
          const sx = pa.x + NODE_W;
          const sy = pa.y + NODE_H / 2;
          return h('path', {
            className: 'kettle-link-preview',
            d: 'M ' + sx + ' ' + sy + ' L ' + linkDrag.x + ' ' + linkDrag.y,
            markerEnd: 'url(#kettle-arrow)',
          });
        })();

        const nodeEls = model.items.map((it) => {
          const pos = positions.get(it.idx) || { x: it.x, y: it.y };
          return h(
            'div',
            {
              key: 'node' + it.idx,
              className: 'kettle-node' + (selected === it.name ? ' kettle-node-selected' : ''),
              'data-name': it.name,
              'data-idx': it.idx,
              style: { left: pos.x, top: pos.y, width: NODE_W, height: NODE_H },
              title: it.name + ' · ' + typeLabel(it.type),
              onPointerDown: (e) => onNodePointerDown(e, it),
            },
            h(
              'div',
              {
                className: 'kettle-node-icon',
                style: {
                  color: categoryColor(it.type),
                  borderColor: 'color-mix(in srgb, ' + categoryColor(it.type) + ' 55%, transparent)',
                  background: 'color-mix(in srgb, ' + categoryColor(it.type) + ' 13%, #ffffff)',
                },
              },
              iconGlyph(it.type)
            ),
            h('div', { className: 'kettle-node-name' }, it.name || '未命名'),
            h('span', {
              className: 'kettle-node-link',
              title: '拖到另一个步骤建立跳线',
              onPointerDown: (e) => startLinkDrag(e, it),
            })
          );
        });

        return h(
          'div',
          {
            className: 'kettle-canvas',
            ref: canvasRef,
            onPointerDown: onCanvasPointerDown,
            onPointerMove: onCanvasPointerMove,
            onPointerUp: onCanvasPointerUp,
            onPointerCancel: onCanvasPointerCancel,
            onWheel,
          },
          h(
            'div',
            { className: 'kettle-world', style: { transform: 'translate(' + view.tx + 'px, ' + view.ty + 'px) scale(' + view.scale + ')' } },
            h(
              'svg',
              { className: 'kettle-hops', width: 5000, height: 4000 },
              h(
                'defs',
                null,
                h(
                  'marker',
                  {
                    id: 'kettle-arrow',
                    viewBox: '0 0 10 10',
                    refX: 9,
                    refY: 5,
                    markerWidth: 8,
                    markerHeight: 8,
                    markerUnits: 'userSpaceOnUse',
                    orient: 'auto',
                  },
                  h('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: '#4a6fa5' })
                )
              ),
              hopEls,
              linkPreview
            ),
            nodeEls
          )
        );
      };

      return h(
        'div',
        { className: 'kettle-root', onDragOver, onDragLeave, onDrop },
        h('style', { dangerouslySetInnerHTML: { __html: STYLE } }),
        h('input', { ref: fileRef, type: 'file', accept: '.ktr,.kjb,.xml,application/xml,text/xml', style: { display: 'none' }, onChange: onPickFile }),
        h(
          'div',
          { className: 'kettle-toolbar' },
          h('span', { className: 'kettle-title' }, 'Kettle 转换工作台'),
          model ? h('span', { className: 'kettle-badge' }, model.kind === 'ktr' ? '转换 .ktr' : '作业 .kjb') : null,
          meta ? h('span', { className: 'kettle-file', title: meta.fileName }, (dirty ? '● ' : '') + meta.fileName) : null,
          h('button', { className: 'kettle-btn', onClick: openPicker }, model ? '打开…' : '打开文件'),
          model ? h('button', { className: 'kettle-btn', onClick: onSave }, '另存为') : null,
          model ? h('button', { className: 'kettle-btn', onClick: onCopy }, '复制 XML') : null,
          model ? h('button', { className: 'kettle-btn', disabled: !undoStack.length, title: '撤销上一步操作', onClick: undo }, '撤销') : null,
          model ? h('button', { className: 'kettle-btn', disabled: !redoStack.length, title: '重做', onClick: redo }, '重做') : null,
          model ? h('button', { className: 'kettle-btn', onClick: () => fitView() }, '适应画布') : null,
          model ? h('button', { className: 'kettle-btn', onClick: () => setTab('issues') }, '校验') : null,
          model ? h('button', { className: 'kettle-btn kettle-btn-primary', onClick: onTest }, '▶ 试跑') : null,
          model ? h('button', { className: 'kettle-btn', onClick: onGen }, '生成测试数据') : null
        ),
        error ? h('div', { className: 'kettle-error' }, error) : null,
        !model
          ? h(EmptyState, { onPick: openPicker, dragging })
          : h(
              React.Fragment,
              null,
              h(
                'div',
                { className: 'kettle-main' },
                h(Palette, { kind: model.kind, onAdd: addStepToCanvas }),
                renderCanvas(),
                h(Inspector, {
                  model,
                  item: selectedItem,
                  hop: selectedHop !== null ? (model ? model.hops[selectedHop] || null : null) : null,
                  onField: changeField,
                  onApplyGroup: applyGroupXml,
                  onHopField: changeHopField,
                  onHopToggle: toggleHop,
                  mutate,
                  onDeleteItem: handleDeleteItem,
                  onDeleteHop: handleDeleteHop,
                })
              ),
              h(BottomPanel, {
                model,
                issues,
                tab,
                setTab,
                run,
                gen,
                rowCount,
                setRowCount,
                onTest,
                onGen,
              }),
              editing && selectedItem
                ? h(
                    'div',
                    {
                      className: 'kettle-modal-mask',
                      onPointerDown: (e) => {
                        if (e.target === e.currentTarget) cancelEditing();
                      },
                    },
                    STEP_EDITORS[selectedItem.type]
                      ? h(STEP_EDITORS[selectedItem.type], {
                          key: selectedItem.name,
                          model,
                          item: selectedItem,
                          mutate,
                          onSelect: (nm) => {
                            setSelected(nm);
                          },
                          onClose: confirmEditing,
                          onCancel: cancelEditing,
                          showToast,
                        })
                      : h(
                          'div',
                          { className: 'kettle-modal kettle-dlg' },
                          h(
                            'div',
                            { className: 'kettle-dlg-title' },
                            h(
                              'span',
                              {
                                className: 'kettle-dlg-ico',
                                style: {
                                  color: categoryColor(selectedItem.type),
                                  borderColor: 'color-mix(in srgb, ' + categoryColor(selectedItem.type) + ' 55%, transparent)',
                                  background: 'color-mix(in srgb, ' + categoryColor(selectedItem.type) + ' 13%, #ffffff)',
                                },
                              },
                              iconGlyph(selectedItem.type)
                            ),
                            h('b', null, typeLabel(selectedItem.type)),
                            h('span', { className: 'kettle-muted', style: { marginLeft: 6 } }, selectedItem.name),
                            h('button', { className: 'kettle-dlg-x', title: '取消', onClick: cancelEditing }, '✕')
                          ),
                          h(
                            'div',
                            { className: 'kettle-dlg-body' },
                            h(Inspector, {
                              model,
                              item: selectedItem,
                              onField: changeField,
                              onApplyGroup: applyGroupXml,
                              onHopField: changeHopField,
                              onHopToggle: toggleHop,
                              mutate,
                              onDeleteItem: handleDeleteItem,
                              onDeleteHop: handleDeleteHop,
                            })
                          ),
                          h(
                            'div',
                            { className: 'kettle-dlg-foot' },
                            h('span', { className: 'kettle-muted' }, '该步骤暂用通用属性编辑；已对齐的 kettleweb 风格步骤可双击打开同款编辑框'),
                            h(
                              'div',
                              { className: 'kettle-dlg-foot-right' },
                              h('button', { className: 'kettle-btn kettle-btn-primary', onClick: confirmEditing }, '确定(O)'),
                              h('button', { className: 'kettle-btn', onClick: cancelEditing }, '取消(C)')
                            )
                          )
                        )
                      )
                : null,
        toast ? h('div', { className: 'kettle-toast' }, toast) : null
            )
      );
    }

    function KettleTitle() {
      return h('span', { style: { whiteSpace: 'nowrap' } }, 'Kettle 转换');
    }

    const OPEN_BUTTON_STYLE = {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      height: 28,
      padding: '0 10px',
      borderRadius: 999,
      border: '1px solid var(--dsw-alias-border-l2, #cbd5e1)',
      background: 'var(--dsw-alias-bg-layer-2, #f1f5f9)',
      color: 'var(--dsw-alias-label-secondary, #475569)',
      fontSize: 12,
      fontFamily: 'inherit',
      cursor: 'pointer',
      whiteSpace: 'nowrap',
    };

    return {
      inject: ['slots', 'sidebarRight', 'sidebarRightTabs'],
      apply(ctx) {
        ctx.effect(
          () =>
            ctx.sidebarRightTabs.register({
              id: TAB_ID,
              kind: KIND,
              keepMounted: true,
              priority: 'extension',
              title: () => 'Kettle 转换',
              guide: [{ id: 'open', order: 40, title: () => 'Kettle 转换', description: () => '打开 .ktr / .kjb 文件，编辑并试跑' }],
            }),
          'kettle.tab'
        );
        ctx.effect(
          () =>
            ctx.slots.inject('sidebar.right.pane.tab', () =>
              ctx.slots.register({ name: 'sidebar.right.pane.tab', key: TAB_ID }, KettleApp)
            ),
          'kettle.tab.body'
        );
        ctx.effect(
          () =>
            ctx.slots.inject('sidebar.right.pane.tab.title', () =>
              ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: TAB_ID }, KettleTitle)
            ),
          'kettle.tab.title'
        );
        function OpenKettleButton() {
          return h(
            'button',
            { type: 'button', style: OPEN_BUTTON_STYLE, title: '打开 Kettle 转换工作台', onClick: () => ctx.sidebarRight.openTab(KIND) },
            'Kettle 转换'
          );
        }
        ctx.effect(
          () =>
            ctx.slots.inject('conversation.composer.dock', () =>
              ctx.slots.register({ name: 'conversation.composer.dock', id: 'dsh-kettle-open', order: 5 }, OpenKettleButton)
            ),
          'kettle.open.button'
        );
      },
      __test: {
        parseSelectColumns,
        generateRows,
        sampleValue,
        typeLabel,
        parseFilterConditions,
        evalCond,
        runTest,
        validateModel,
        generateInputData,
        collectItemElements,
        collectHopElements,
        findCycle,
        addStep,
        addHop,
        deleteItemEl,
        deleteHopEl,
        groupChildTag,
        groupColumns,
        GROUP_ROW_COLS,
        removeEl,
        serializeDoc,
        uniqueName,
        STEP_DEFAULTS,
        PALETTE,
        STEP_EDITORS,
        createStepElement,
        readTableInputDraft,
        readTableOutputDraft,
        readConstantDraft,
        readSystemInfoDraft,
        readXmlInputDraft,
        readSelectValuesDraft,
        readValueMapperDraft,
        readJsonOutputDraft,
      },
    };
  },
});
