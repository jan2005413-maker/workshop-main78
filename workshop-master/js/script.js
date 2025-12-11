
var bookDataFromLocalStorage = [];
var bookLendDataFromLocalStorage =[];

var state="";

var stateOption={
    "add":"add",
    "update":"update"
}


$(function () {
    loadBookData();
    registerRegularComponent();

    //Kendo Window reference
    //初始化：Configuration
    //初始化後、在其他時間顛要控制 Kendo 物件：Methods、key data("kendoXXXX")
    //初始化時綁定 Kendo 的事件(Ex.當 Kendo Window 關閉時要做一些事情(Call function)：Events
    //https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/ui/window#configuration
    $("#book_detail_area").kendoWindow({
        width: "1200px",
        title: "新增書籍",
        visible: false,
        modal: true,
        actions: [
            "Close"
        ]
    }).data("kendoWindow").center();

    // 初始化 Kendo Validator 用於表單驗證
    $("#book_detail_form").kendoValidator({
        messages: {
            required: "此欄位為必填"
        }
    });

    $("#book_record_area").kendoWindow({
        width: "700px",
        title: "借閱紀錄",
        visible: false,
        modal: true,
        actions: [
            "Close"
        ]
    }).data("kendoWindow").center();
    

    $("#btn_add_book").click(function (e) {
        e.preventDefault();
        state=stateOption.add;

        setStatusKeepRelation(state);

        $("#btn-save").css("display","");        
        $("#book_detail_area").data("kendoWindow").title("新增書籍");
        $("#book_detail_area").data("kendoWindow").open();
    });


    $("#btn_query").click(function (e) {
        e.preventDefault();
        queryBook();
    });

    $("#btn_clear").click(function (e) {
        e.preventDefault();

        clear();
        queryBook();
    });

    $("#btn-save").click(function (e) {
        e.preventDefault();
        
        // 使用 Kendo Validator 檢查必填欄位
        var validator = $("#book_detail_form").data("kendoValidator");
        if (validator.validate()) {
            // 驗證成功，執行保存邏輯
            switch (state) {
                case "add":
                    addBook();
                    break;
                case "update":
                    updateBook('9999');
                break;
                default:
                    break;
            }
        } else {
            // 驗證失敗，會自動顯示紅色錯誤訊息在欄位旁
            console.log("表單驗證失敗，請填寫所有必填欄位");
        }
        
    });

    $("#book_grid").kendoGrid({
        dataSource: {
            data: bookDataFromLocalStorage,
            schema: {
                model: {
                    id:"BookId",
                    fields: {
                        BookId: { type: "int" },
                        BookClassName: { type: "string" },
                        BookName: { type: "string" },
                        BookBoughtDate: { type: "string" },
                        BookStatusName: { type: "string" },
                        BookKeeperCname: { type: "string" }
                    }
                }
            },
            pageSize: 20,
        },
        height: 550,
        sortable: true,
        pageable: {
            input: true,
            numeric: false
        },
        columns: [
            { field: "BookId", title: "書籍編號", width: "10%" },
            { field: "BookClassName", title: "圖書類別", width: "15%" },
            { field: "BookName", title: "書名", width: "30%" ,
              template: "<a style='cursor:pointer; color:blue' onclick='showBookForDetail(event,#:BookId #)'>#: BookName #</a>"
            },
            { field: "BookBoughtDate", title: "購書日期", width: "15%" },
            { field: "BookStatusName", title: "借閱狀態", width: "15%" },
            { field: "BookKeeperCname", title: "借閱人", width: "15%" },
            { command: { text: "借閱紀錄", click: showBookLendRecord }, title: " ", width: "120px" },
            { command: { text: "修改", click: showBookForUpdate }, title: " ", width: "100px" },
            { command: { text: "刪除", click: deleteBook }, title: " ", width: "100px" }
        ]

    });

    $("#book_record_grid").kendoGrid({
        dataSource: {
            data: [],
            schema: {
                model: {
                    fields: {
                        LendDate: { type: "string" },
                        BookKeeperId: { type: "string" },
                        BookKeeperEname: { type: "string" },
                        BookKeeperCname: { type: "string" }
                    }
                }
            },
            pageSize: 20,
        },
        height: 250,
        sortable: true,
        pageable: {
            input: true,
            numeric: false
        },
        columns: [
            { field: "LendDate", title: "借閱日期", width: "10%" },
            { field: "BookKeeperId", title: "借閱人編號", width: "10%" },
            { field: "BookKeeperEname", title: "借閱人英文姓名", width: "15%" },
            { field: "BookKeeperCname", title: "借閱人中文姓名", width: "15%" },
        ]
    });

})

/**
 * 初始化 localStorage 資料
 * 將 data 內的 book-data.js..bookData；book-lend-record.js..lendData 寫入 localStorage 作為"資料庫"使用
 */
function loadBookData() {
    bookDataFromLocalStorage = JSON.parse(localStorage.getItem("bookData"));
    if (bookDataFromLocalStorage == null) {
        bookDataFromLocalStorage = bookData;
        localStorage.setItem("bookData", JSON.stringify(bookDataFromLocalStorage));
    }

    bookLendDataFromLocalStorage = JSON.parse(localStorage.getItem("lendData"));
    if (bookLendDataFromLocalStorage == null) {
        bookLendDataFromLocalStorage = lendData;
        localStorage.setItem("lendData", JSON.stringify(bookLendDataFromLocalStorage));
    }
}

function onChange() {
    // 從下拉選單獲取選中的類別代碼
    var selectedValue = $("#book_class_d").data("kendoDropDownList").value();
    var $img = $("#book_image_d");

    if (selectedValue === "") {
        // 未選擇時顯示預設圖片
        $img.off('error').attr('src', 'image/optional.jpg');
        return;
    }

    // 優先嘗試 image/{value}.jpg
    var primary = "image/" + selectedValue + ".jpg";
    // 若沒有 primary，某些類別使用 ...CD.jpg（例如 SE -> SECD.jpg）
    var alt = "image/" + selectedValue + "CD.jpg";

    // 設定錯誤處理：若 primary 載入失敗則嘗試 alt，若 alt 也失敗則回落到 optional.jpg
    $img.off('error').on('error', function () {
        var cur = $img.attr('src');
        if (cur === primary) {
            $img.off('error').attr('src', alt);
        } else {
            $img.off('error').attr('src', 'image/optional.jpg');
        }
    });

    // 觸發載入 primary
    $img.attr('src', primary);
}


/**
 * 新增書籍
 */
function addBook() {
    //計算新的BookId 找目前最大的ID+1
    var newId = 1;
    if (bookDataFromLocalStorage.length > 0) {
        //使用Math.max 找出目前資料中最大的BookId
        var maxId = Math.max.apply(Math, bookDataFromLocalStorage.map(function(o) { return o.BookId; }));
        newId = maxId + 1;
    }

    //取得畫面上的資料
    var bookClassId = $("#book_class_d").data("kendoDropDownList").value();
    var bookClassName = $("#book_class_d").data("kendoDropDownList").text(); //取得選單文字
    var boughtDate = $("#book_bought_date_d").data("kendoDatePicker").value();

    var book = {
        "BookId": newId,
        "BookName": $("#book_name_d").val(),
        "BookClassId": bookClassId,
        "BookClassName": bookClassName,
        "BookBoughtDate": kendo.toString(boughtDate, "yyyy-MM-dd"), //轉成字串格式
        "BookStatusId": "A",          //預設A
        "BookStatusName": "可以借出",  //預設可以借出
        "BookKeeperId": "",
        "BookKeeperCname": "",
        "BookKeeperEname": "",
        "BookAuthor": $("#book_author_d").val(),
        "BookPublisher": $("#book_publisher_d").val(),
        "BookNote": $("#book_note_d").val() //假設textarea ID是book_note_d
    };

    //更新LocalStorage
    bookDataFromLocalStorage.push(book);
    localStorage.setItem("bookData", JSON.stringify(bookDataFromLocalStorage));

    //更新畫面Grid
    var grid = $("#book_grid").data("kendoGrid");
    grid.dataSource.add(book);

    alert("新增成功！");
    $("#book_detail_area").data("kendoWindow").close();
}

 /**
 * 更新書籍
 * @param {} bookId
 */
function updateBook(bookId) {
    //從hidden field取得當前編輯的正確BookId
    var currentBookId = $("#book_id_d").val(); 
    
    //在LocalStorage資料中找到這本書
    var bookIndex = bookDataFromLocalStorage.findIndex(m => m.BookId == currentBookId);
    if (bookIndex === -1) return; //找不到就結束
    
    var book = bookDataFromLocalStorage[bookIndex];

    //讀取畫面輸入更新物件
    book.BookName = $("#book_name_d").val();
    book.BookAuthor = $("#book_author_d").val();
    book.BookPublisher = $("#book_publisher_d").val();
    book.BookNote = $("#book_note_d").val();
    book.BookBoughtDate = kendo.toString($("#book_bought_date_d").data("kendoDatePicker").value(), "yyyy-MM-dd");

    //處理圖書類別 更新ID和Name
    book.BookClassId = $("#book_class_d").data("kendoDropDownList").value();
    book.BookClassName = $("#book_class_d").data("kendoDropDownList").text();

    //處理借閱狀態
    var statusId = $("#book_status_d").data("kendoDropDownList").value();
    var statusText = $("#book_status_d").data("kendoDropDownList").text();
    book.BookStatusId = statusId;
    book.BookStatusName = statusText;

    //處理借閱人
    var keeperId = $("#book_keeper_d").data("kendoDropDownList").value();
    var keeperName = $("#book_keeper_d").data("kendoDropDownList").text();
    
    //如果是可以借出或不可借出 清空借閱人
    if (statusId === "A" || statusId === "U") {
        book.BookKeeperId = "";
        book.BookKeeperCname = "";
        book.BookKeeperEname = "";
    } else {
        //如果已借出 填入借閱人資訊
        book.BookKeeperId = keeperId;
        book.BookKeeperCname = keeperName; 
        //這裡偷懶直接把中文名當英文名用 因為選單只有Text
        var member = memberData.find(m => m.UserId == keeperId);
        book.BookKeeperEname = member ? member.UserEname : ""; 
    }

    //更新LocalStorage
    bookDataFromLocalStorage[bookIndex] = book;
    localStorage.setItem("bookData", JSON.stringify(bookDataFromLocalStorage));

    //更新畫面 Grid
    var grid = $("#book_grid").data("kendoGrid");
    //確保Grid資料正確 重新抓一次updated的item
    var gridItem = grid.dataSource.get(currentBookId);
    if(gridItem){
        //把所有屬性複製過去以更新 UI
        for (var key in book) {
            gridItem.set(key, book[key]);
        }
    }

    //檢查是否需要新增借閱紀錄(B:已借出, C:已借出未領)
    if (statusId === "B" || statusId === "C") {
        addBookLendRecord();
    }

    alert("修改成功！");
    $("#book_detail_area").data("kendoWindow").close();
    
    //清除查詢條件並重整
    //clear(); 
}

 /**新增借閱紀錄 */
 function addBookLendRecord() {  
    // 取得書籍編號
    var bookId = $("#book_id_d").val();
    if (!bookId) {
        console.error("書籍編號未設定");
        return;
    }
    
    // 取得借閱人資訊
    var bookKeeperId = $("#book_keeper_d").data("kendoDropDownList").value();
    var bookKeeper = memberData.find(m => m.UserId == bookKeeperId);
    
    if (!bookKeeperId || !bookKeeper) {
        console.error("借閱人未選擇");
        return;
    }
    
    // 建立借閱紀錄物件
    var lendRecord = {
        BookId: parseInt(bookId),
        LendDate: kendo.toString(new Date(), "yyyy-MM-dd"),
        BookKeeperId: bookKeeperId,
        BookKeeperEname: bookKeeper.UserEname || "",
        BookKeeperCname: bookKeeper.UserCname
    };
    
    // 加入借閱紀錄到 localStorage
    bookLendDataFromLocalStorage.push(lendRecord);
    localStorage.setItem("lendData", JSON.stringify(bookLendDataFromLocalStorage));
    
    // 更新書籍的借閱人資訊
    var grid = $("#book_grid").data("kendoGrid");
    var bookIndex = bookDataFromLocalStorage.findIndex(m => m.BookId == parseInt(bookId));
    if (bookIndex !== -1) {
        var book = bookDataFromLocalStorage[bookIndex];
        book.BookKeeperId = bookKeeperId;
        book.BookKeeperCname = bookKeeper.UserCname;
        book.BookKeeperEname = bookKeeper.UserEname || "";
        book.BookStatusId = $("#book_status_d").data("kendoDropDownList").value();
        book.BookStatusName = bookStatusData.find(m => m.StatusId == book.BookStatusId)?.StatusText || "";
        
        // 更新 localStorage 的書籍資料
        bookDataFromLocalStorage[bookIndex] = book;
        localStorage.setItem("bookData", JSON.stringify(bookDataFromLocalStorage));
        
        // 更新 Grid 顯示
        var gridItem = grid.dataSource.get(parseInt(bookId));
        if (gridItem) {
            for (var key in book) {
                gridItem.set(key, book[key]);
            }
        } else {
            grid.dataSource.pushUpdate(book);
        }
    }
    
    console.log("借閱紀錄新增成功", lendRecord);
 }

 /**
  * 查詢
  */
function queryBook(){
    
    var grid=getBooGrid();

    var bookClassId=$("#book_class_q").data("kendoDropDownList").value() ?? "";


    var filtersCondition=[];
    if(bookClassId!=""){
        filtersCondition.push({ field: "BookClassId", operator: "contains", value: bookClassId });
    }

    grid.dataSource.filter({
        logic: "and",
        filters:filtersCondition
    });
}

function deleteBook(e) {
    
    var grid = $("#book_grid").data("kendoGrid");    
    var row = grid.dataItem(e.target.closest("tr"));

    grid.dataSource.remove(row);    
    alert("刪除成功");

}


/**
 * 顯示圖書編輯畫面
 * @param {} e 
 */
function showBookForUpdate(e) {
    e.preventDefault();

    state=stateOption.update;
    $("#book_detail_area").data("kendoWindow").title("修改書籍");
    $("#btn-save").css("display","");

    var grid = getBooGrid();
    var bookId = grid.dataItem(e.target.closest("tr")).BookId;

    bindBook(bookId);
    
    setStatusKeepRelation();
    $("#book_detail_area").data("kendoWindow").open();
}

/**
 * 顯示圖書明細畫面
 * @param {} e 
 * @param {*} bookId 
 */
function showBookForDetail(e,bookId) {
    e.preventDefault();

    $("#book_detail_area").data("kendoWindow").title("書籍明細");
    
    // 隱藏保存按鈕（明細模式下只讀取，不修改）
    $("#btn-save").css("display","none");
    
    // 繫結書籍資料
    bindBook(bookId);
    
    // 設置所有欄位為唯讀
    setDetailReadOnly(true);
    
    // 打開視窗
    $("#book_detail_area").data("kendoWindow").open();
}

/**
 * 設置詳細資料視窗為唯讀或編輯模式
 * @param {boolean} isReadOnly - true 表示唯讀，false 表示可編輯
 */
function setDetailReadOnly(isReadOnly) {
    if (isReadOnly) {
        // 設為唯讀模式
        $("#book_class_d").data("kendoDropDownList").enable(false);
        $("#book_name_d").prop("readonly", true);
        $("#book_author_d").prop("readonly", true);
        $("#book_publisher_d").prop("readonly", true);
        $("#book_note_d").prop("readonly", true);
        $("#book_bought_date_d").data("kendoDatePicker").enable(false);
        $("#book_status_d").data("kendoDropDownList").enable(false);
        $("#book_keeper_d").data("kendoDropDownList").enable(false);
    } else {
        // 設為編輯模式
        $("#book_class_d").data("kendoDropDownList").enable(true);
        $("#book_name_d").prop("readonly", false);
        $("#book_author_d").prop("readonly", false);
        $("#book_publisher_d").prop("readonly", false);
        $("#book_note_d").prop("readonly", false);
        $("#book_bought_date_d").data("kendoDatePicker").enable(true);
        $("#book_status_d").data("kendoDropDownList").enable(true);
        $("#book_keeper_d").data("kendoDropDownList").enable(true);
    }
}

/**
 * 繫結圖書資料
 * @param {*} bookId 
 */
function bindBook(bookId){
    var book = bookDataFromLocalStorage.find(m => m.BookId == bookId);
    $("#book_id_d").val(bookId);
    $("#book_name_d").val(book.BookName || "");
    $("#book_author_d").val(book.BookAuthor || "");
    $("#book_publisher_d").val(book.BookPublisher || "");
    $("#book_note_d").val(book.BookNote || "");

    //TODO : 完成尚未完成的程式碼
    //設定購書日期到 DatePicker
    var dp = $("#book_bought_date_d").data("kendoDatePicker");
    if (dp) {
        var parsed = kendo.parseDate(book.BookBoughtDate, "yyyy-MM-dd");
        dp.value(parsed);
    } else {
        $("#book_bought_date_d").val(book.BookBoughtDate || "");
    }

    // 設定下拉選單的值
    var cls = $("#book_class_d").data("kendoDropDownList");
    if (cls) cls.value(book.BookClassId || "");

    var status = $("#book_status_d").data("kendoDropDownList");
    if (status) status.value(book.BookStatusId || "");

    var keeper = $("#book_keeper_d").data("kendoDropDownList");
    if (keeper) keeper.value(book.BookKeeperId || "");

    // 更新圖片（重用 onChange 的行為）
    try { onChange(); } catch (ex) { }

}

function showBookLendRecord(e) {

    //TODO : 請補齊未完成的功能
    var grid = getBooGrid();
    var dataItem=grid.dataItem(e.target.closest("tr"))
    var bookId = dataItem.BookId;
    var bookLendRecordData = (bookLendDataFromLocalStorage || []).filter(function (r) {
        return r.BookId == bookId;
    });

    //將篩選後的紀錄繫結到借閱紀錄 Kendo Grid
    //確保 Grid 實例存在
    var recordGrid = $("#book_record_grid").data("kendoGrid");
    if (recordGrid) {
        recordGrid.dataSource.data(bookLendRecordData);
    } else {
        console.error("#book_record_grid 尚未初始化為 Kendo Grid");
        return; 
    }

    //設定 Kendo Window 的標題為書名，並開啟彈窗
    var recordWindow = $("#book_record_area").data("kendoWindow");
    
    if (recordWindow) {
        // 設定標題，包含書名
        recordWindow.title(dataItem.BookName + " - 借閱紀錄"); 
        // 開啟視窗
        recordWindow.open();
    } else {
        console.error("錯誤：#book_record_area 尚未初始化為 Kendo Window，無法開啟視窗。");
    }
}

/**
 * 清畫面
 * @param {*} area 
 */
function clear(area) {
    //TODO : 請補齊未完成的功能
    $("#book_name_q").val("");

}

/**
 * 設定借閱狀態與借閱人關聯
 */
//我修改在下面 這裡是老師原本的
// function setStatusKeepRelation() { 
//      TODO : 請補齊借閱人與借閱狀態相關邏輯
//     switch (state) {
//         case "add"://新增狀態
//             $("#book_status_d_col").css("display","none");
//             $("#book_keeper_d_col").css("display","none");
        
//             $("#book_status_d").prop('required',false);
//             $("#book_keeper_d").prop('required',false);            
//             break;
//         case "update"://修改狀態

//             $("#book_status_d").prop('required',true);

//             var bookStatusId=$("#book_status_d").data("kendoDropDownList").value();

//             if(bookStatusId=="A" || bookStatusId=="U"){
//                 $("#book_keeper_d").prop('required',false);
//                 $("#book_keeper_d").data("kendoDropDownList").value("");
//                 $("#book_detail_area").data("kendoValidator").validateInput($("#book_keeper_d"));
                     
//             }else{
//                 $("#book_keeper_d").prop('required',true);
//             }
//             break;
//         default:
//             break;
//     }
    
//  }
function setStatusKeepRelation() {
    
    //取得下拉選單物件
    var keeperDropDown = $("#book_keeper_d").data("kendoDropDownList");
    var statusDropDown = $("#book_status_d").data("kendoDropDownList");
    
    //如果選單還沒建立好 就先不執行
    if (!keeperDropDown || !statusDropDown) return;

    switch (state) {
        case "add": 

            $("#book_status_d").closest(".form-group").hide();
            $("#book_keeper_d").closest(".form-group").hide();
            
            $("#book_status_d_col").hide();
            $("#book_keeper_d_col").hide();

            $("#book_status_d").prop('required', false);
            $("#book_keeper_d").prop('required', false);
            break;

        case "update": 

            $("#book_status_d").closest(".form-group").show();
            $("#book_keeper_d").closest(".form-group").show();
            
            $("#book_status_d_col").show();
            $("#book_keeper_d_col").show();

            $("#book_status_d").prop('required', true);

            var bookStatusId = statusDropDown.value();

            //邏輯判斷 B:已借出 U:已借出未領 (已借出借閱人能選)
            if (bookStatusId == "B" || bookStatusId == "U") {
                keeperDropDown.enable(true);
                $("#book_keeper_d").prop('required', true);
            } else {
                keeperDropDown.value("");    
                keeperDropDown.enable(false); 
                $("#book_keeper_d").prop('required', false);

                var validator = $("#book_detail_form").data("kendoValidator");
                if (validator) {
                    validator.hideMessages(); 
                }
            }
            break;
            
        default:
            break;
    }
}

 /**
  * 生成畫面所需的 Kendo 控制項
  */
function registerRegularComponent(){
    $("#book_class_q").kendoDropDownList({
        dataTextField: "text",
        dataValueField: "value",
        dataSource: classData,
        optionLabel: "請選擇",
        index: 0
    });

    $("#book_class_d").kendoDropDownList({
        dataTextField: "text",
        dataValueField: "value",
        dataSource: classData,
        optionLabel: "請選擇",
        index: 0,
        change: onChange
    });

    $("#book_keeper_q").kendoDropDownList({
        dataTextField: "UserCname",
        dataValueField: "UserId",
        dataSource: memberData,
        optionLabel: "請選擇",
        index: 0
    });

    $("#book_keeper_d").kendoDropDownList({
        dataTextField: "UserCname",
        dataValueField: "UserId",
        dataSource: memberData,
        optionLabel: "請選擇",
        index: 0
    });

    $("#book_status_q").kendoDropDownList({
        dataTextField: "StatusText",
        dataValueField: "StatusId",
        dataSource: bookStatusData,
        optionLabel: "請選擇",
        index: 0
    });

    $("#book_status_d").kendoDropDownList({
        dataTextField: "StatusText",
        dataValueField: "StatusId",
        dataSource: bookStatusData,
        optionLabel: "請選擇",
        change:setStatusKeepRelation,
        index: 0
    });


    $("#book_bought_date_d").kendoDatePicker({
        value: new Date()
    });
}

/**
 * 取得畫面上的 BookGrid
 * @returns 
 */
function getBooGrid(){
    return $("#book_grid").data("kendoGrid");
}