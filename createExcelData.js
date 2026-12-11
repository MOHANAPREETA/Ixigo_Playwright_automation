const path = require('path');
const fs = require('fs');
const ExcelJS = require('exceljs');

async function createExcelTestData() {
    const workbook = new ExcelJS.Workbook();

    workbook.creator = 'Playwright Automation';
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet('IxigoData');

    worksheet.columns = [
        {
            header: 'testCaseId',
            key: 'testCaseId',
            width: 16
        },
        {
            header: 'mobileNumber',
            key: 'mobileNumber',
            width: 18
        },
        {
            header: 'fromCode',
            key: 'fromCode',
            width: 12
        },
        {
            header: 'toCode',
            key: 'toCode',
            width: 12
        },
        {
            header: 'journeyDate',
            key: 'journeyDate',
            width: 16
        },
        {
            header: 'travelClass',
            key: 'travelClass',
            width: 14
        },
        {
            header: 'fullName',
            key: 'fullName',
            width: 20
        },
        {
            header: 'age',
            key: 'age',
            width: 10
        },
        {
            header: 'gender',
            key: 'gender',
            width: 14
        },
        {
            header: 'berthPreference',
            key: 'berthPreference',
            width: 20
        },
        {
            header: 'nationality',
            key: 'nationality',
            width: 16
        }
    ];

    worksheet.addRow({
        testCaseId: 'IXIGO_001',
        mobileNumber: '8438542755',
        fromCode: 'MS',
        toCode: 'ED',
        journeyDate: '28-12-2026',
        travelClass: 'SL',
        fullName: 'Mohana',
        age: 24,
        gender: 'Female',
        berthPreference: 'Lower Berth',
        nationality: 'India'
    });

    worksheet.getRow(1).font = {
        bold: true,
        color: {
            argb: 'FFFFFFFF'
        }
    };

    worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: {
            argb: 'FF1F4E78'
        }
    };

    worksheet.getRow(1).alignment = {
        horizontal: 'center',
        vertical: 'middle'
    };

    worksheet.views = [
        {
            state: 'frozen',
            ySplit: 1
        }
    ];

    const outputDirectory = path.join(
        __dirname,
        'test-data'
    );

    if (!fs.existsSync(outputDirectory)) {
        fs.mkdirSync(outputDirectory, {
            recursive: true
        });
    }

    const outputPath = path.join(
        outputDirectory,
        'ixigo-test-data.xlsx'
    );

    await workbook.xlsx.writeFile(outputPath);

    console.log('Excel file created successfully:');
    console.log(outputPath);
}

createExcelTestData().catch(error => {
    console.error('Unable to create Excel file:');
    console.error(error);
    process.exit(1);
});