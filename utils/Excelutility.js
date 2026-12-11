const path = require('path');
const fs = require('fs');
const ExcelJS = require('exceljs');

class ExcelUtility {
    static async getRowAsObject(
        fileName,
        sheetName,
        testCaseId
    ) {
        const filePath = path.resolve(fileName);

        console.log('Reading Excel file:');
        console.log(filePath);

        if (!fs.existsSync(filePath)) {
            throw new Error(
                `Excel file was not found: ${filePath}`
            );
        }

        const fileExtension = path.extname(filePath);

        if (fileExtension.toLowerCase() !== '.xlsx') {
            throw new Error(
                `Expected an .xlsx file but received: ` +
                `${fileExtension}`
            );
        }

        const fileStats = fs.statSync(filePath);

        if (fileStats.size === 0) {
            throw new Error(
                `Excel file is empty: ${filePath}`
            );
        }

        const workbook = new ExcelJS.Workbook();

        try {
            await workbook.xlsx.readFile(filePath);
        } catch (error) {
            throw new Error(
                `ExcelJS could not read the workbook. ` +
                `Create a new plain .xlsx workbook without ` +
                `tables, macros, charts or external connections.\n` +
                `File: ${filePath}\n` +
                `Original error: ${error.message}`
            );
        }

        const worksheet = workbook.getWorksheet(sheetName);

        if (!worksheet) {
            const availableSheets = workbook.worksheets
                .map(sheet => sheet.name)
                .join(', ');

            throw new Error(
                `Worksheet "${sheetName}" was not found. ` +
                `Available worksheets: ${availableSheets || 'None'}`
            );
        }

        const headers = worksheet
            .getRow(1)
            .values
            .slice(1)
            .map(value => String(value ?? '').trim());

        if (headers.length === 0) {
            throw new Error(
                `No headers were found in the first row of ` +
                `"${sheetName}".`
            );
        }

        const testCaseIdColumn =
            headers.indexOf('testCaseId') + 1;

        if (testCaseIdColumn === 0) {
            throw new Error(
                `The sheet must contain a column named ` +
                `"testCaseId". Found headers: ` +
                `${headers.join(', ')}`
            );
        }

        let matchingRow;

        worksheet.eachRow(
            { includeEmpty: false },
            (row, rowNumber) => {
                if (rowNumber === 1) {
                    return;
                }

                const currentTestCaseId =
                    ExcelUtility.getCellValue(
                        row.getCell(testCaseIdColumn)
                    );

                if (
                    String(currentTestCaseId).trim() ===
                    String(testCaseId).trim()
                ) {
                    matchingRow = row;
                }
            }
        );

        if (!matchingRow) {
            throw new Error(
                `No row was found for testCaseId ` +
                `"${testCaseId}" in sheet "${sheetName}".`
            );
        }

        const testData = {};

        headers.forEach((header, index) => {
            if (!header) {
                return;
            }

            const cell = matchingRow.getCell(index + 1);

            testData[header] =
                ExcelUtility.getCellValue(cell);
        });

        console.log('Excel data successfully loaded:');
        console.log(testData);

        return testData;
    }

    static getCellValue(cell) {
        const value = cell.value;

        if (value === null || value === undefined) {
            return '';
        }

        if (value instanceof Date) {
            return value;
        }

        if (typeof value === 'object') {
            if (value.result !== undefined) {
                return value.result;
            }

            if (value.text !== undefined) {
                return value.text;
            }

            if (Array.isArray(value.richText)) {
                return value.richText
                    .map(item => item.text)
                    .join('');
            }

            if (
                value.hyperlink !== undefined &&
                value.text !== undefined
            ) {
                return value.text;
            }
        }

        return value;
    }
}

module.exports = { ExcelUtility };