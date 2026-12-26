# Turns an uploaded .xlsx or .csv file into rows of { column => value }.
class EmployeeImport::FileReader
  class Unreadable < StandardError; end

  MAX_BYTES = 5.megabytes
  MAX_UNZIPPED_BYTES = 100.megabytes
  EXTENSIONS = %w[ .xlsx .csv ].freeze

  Row = Data.define(:number, :values)

  def initialize(upload)
    @upload = upload
  end

  def rows
    check_file
    sheet = open_sheet
    raise Unreadable, "The file is empty." if sheet.last_row.nil?
    raise Unreadable, "The file has too many rows. The limit is #{EmployeeSheet::MAX_ROWS}." if sheet.last_row > EmployeeSheet::MAX_ROWS + 1

    keys = columns(sheet.row(1))
    (2..sheet.last_row).filter_map do |number|
      cells = sheet.row(number).map { |cell| cell.is_a?(String) ? cell.strip.presence : cell }
      Row.new(number:, values: keys.zip(cells).to_h) if cells.any?
    end
  end

  private

  def check_file
    raise Unreadable, "Choose an .xlsx or .csv file." unless @upload.respond_to?(:path) && EXTENSIONS.include?(extension)
    raise Unreadable, "The file is larger than 5 MB." if @upload.size > MAX_BYTES
  end

  def extension = File.extname(@upload.original_filename.to_s).downcase

  def open_sheet
    # A small .xlsx can unpack to gigabytes, so check what it claims before opening it.
    if extension == ".xlsx" && Zip::File.open(@upload.path) { |zip| zip.sum(&:size) } > MAX_UNZIPPED_BYTES
      raise Unreadable, "The file is too large when unpacked."
    end
    options = extension == ".csv" ? { csv_options: { encoding: "bom|utf-8" } } : {}
    Roo::Spreadsheet.open(@upload.path, extension: extension.delete("."), **options).tap(&:last_row)
  rescue Zip::Error, CSV::MalformedCSVError, EncodingError, ArgumentError, Roo::Error
    raise Unreadable, "The file could not be read. Save it again as .xlsx or .csv."
  end

  def columns(headings)
    names = EmployeeSheet::COLUMNS.to_h { |key, name| [ name.downcase, key ] }
    keys = headings.map { |heading| names[heading.to_s.strip.downcase] }

    unknown = headings.zip(keys).filter_map { |heading, key| heading.to_s if key.nil? }
    raise Unreadable, "Unknown column: #{unknown.map { |name| name.presence || "(blank)" }.join(", ")}." if unknown.any?
    raise Unreadable, "A column appears twice: #{EmployeeSheet::COLUMNS[keys.tally.key(2)]}." if keys.uniq.size < keys.size
    keys
  end
end
